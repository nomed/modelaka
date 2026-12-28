// Run from the repository root with Node 24 on Linux. Only committed source is tested.
import assert from 'node:assert/strict';
import {execFileSync, spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {copyFileSync, mkdtempSync, mkdirSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';

const pin = process.argv[2];
assert.match(pin ?? '', /^[0-9a-f]{40}$/);
const dir = mkdtempSync(join(tmpdir(), 'archive-recovery-'));
const root = join(dir, 'source');
const state = join(dir, 'state');
const restored = join(dir, 'restored');
const mock = join(dir, 'fixture.mjs');
const hash = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');

function fixture() {
  globalThis.fetch = async url => {
    const json = (body, etag) => new Response(JSON.stringify(body), {
      headers: {'content-type': 'application/json', etag}
    });
    switch (url) {
      case 'https://models.dev/catalog.json':
        if (process.env.FAIL_CATALOG === '1') return new Response(null, {status: 503});
        return json({models: {'lab/m': {id: 'lab/m', name: 'Fixture', limit: {context: 100}}},
          providers: {}}, '"m100"');
      case 'https://registry.npmjs.org/%40openai%2Fcodex':
        return json({name: '@openai/codex', 'dist-tags': {latest: '1.0.0'},
          versions: {'1.0.0': {}}, time: {'1.0.0': '2026-12-22T00:00:00.000Z'}}, '"npm"');
      default:
        throw Error('Unexpected fixture URL');
    }
  };
}

function run(cmd, args, fail = false) {
  const result = spawnSync(cmd, args, {cwd: root, encoding: 'utf8',
    env: {PATH: process.env.PATH, HOME: dir, TMPDIR: dir, FAIL_CATALOG: fail ? '1' : '0',
      NODE_OPTIONS: '--import=' + pathToFileURL(mock).href}});
  assert.equal(result.status, fail ? 1 : 0, result.stderr);
  return JSON.parse(result.stdout);
}

try {
  execFileSync('git', ['clone', '--quiet', '--local', '--no-checkout', '.', root]);
  execFileSync('git', ['-C', root, 'checkout', '--quiet', '--detach', pin]);
  for (const path of [state, restored]) mkdirSync(path, {mode: 0o700});
  writeFileSync(mock, '(' + fixture.toString() + ')();');
  const load = name => import(pathToFileURL(join(root, 'knowledge', name + '.mjs')));
  const {EvidenceArchive} = await load('archive');
  const {MaintenanceJournal} = await load('maintenance');
  const receipts = [];
  function inspect(stage, path) {
    const db = join(path, 'archive.db');
    const {profile, sourceStatus} = run('node', ['scripts/profiles-knowledge.mjs',
      '--archive', db, '--model', 'lab/m']);
    const result = hash([profile.canonicalModelId, profile.presence,
      profile.fields.map(f => [f.predicate, f.state, f.value])]);
    assert.equal(result, '31034f2c7adf2297a1d120127371257d5b106d59c596ed065177b36eb13492a1');
    const archive = new EvidenceArchive(db);
    try {
      const counts = archive.verify();
      assert.deepEqual(counts, {attempts: receipts.length * 2, evidence: 2, blobs: 2});
      const journal = new MaintenanceJournal(archive);
      for (const receipt of receipts) assert.deepEqual(journal.receipt(receipt.id), receipt);
      const content = hash(archive.db.prepare('SELECT source,digest FROM evidence ORDER BY source')
        .all().map(row => [row.source, row.digest]));
      assert.equal(content, '9609b66b5e4564676c2f1ba8d683d26dc0ae5695a26f5c5be0cd304bd1fa0ebe');
      console.log({stage, result, content, counts, health: sourceStatus.condition});
    } finally {
      archive.close();
    }
    return {profile, sourceStatus};
  }

  const args = ['scripts/run-knowledge.sh', '--directory', state];
  const first = run('sh', args).receipt;
  assert.equal(first.revision, pin);
  assert.equal(first.state, 'ok');
  receipts.push(first);
  const baseline = inspect('collection', state);
  assert.equal(baseline.sourceStatus.condition, 'ok');
  const {receipt, backup} = run('sh', [...args, '--backup'], true);
  assert.equal(receipt.revision, pin);
  assert.equal(receipt.state, 'degraded');
  assert.equal(backup.verified, true);
  receipts.push(receipt);
  const statuses = r => r.steps.filter(s => s.stage === 'collect').map(s => [s.scope, s.httpStatus]);
  assert.deepEqual(statuses(first), [['models-dev', 200], ['npm-agent-releases', 200]]);
  assert.deepEqual(statuses(receipt), [['models-dev', 503], ['npm-agent-releases', 200]]);
  copyFileSync(join(state, 'backup-' + receipt.id + '.db'), join(restored, 'archive.db'));
  for (const current of [inspect('replay', state), inspect('restore', restored)]) {
    assert.deepEqual(current.profile, baseline.profile);
    const {condition, lastSuccess, lastAttempt} = current.sourceStatus;
    assert.equal(condition, 'error');
    assert.deepEqual(lastSuccess, baseline.sourceStatus.lastSuccess);
    assert.equal(lastAttempt.http_status, 503);
    assert.equal(lastAttempt.error, 'http');
    assert.equal(lastAttempt.evidence_id, null);
  }
  console.log('PASS', pin);
} finally {
  rmSync(dir, {recursive: true, force: true});
}
