#!/usr/bin/env node
// Dependency-free validation of modelaka data files.
import {readFileSync, readdirSync, lstatSync} from 'node:fs';
import {join, basename} from 'node:path';
import {fileURLToPath} from 'node:url';
import {UPSTREAM_CATALOG_URL, canonicalIndex} from './upstream.mjs';
import {validateGuidance} from './guidance.mjs';
import {coverageErrors} from '../knowledge/coverage.mjs';

const ENTRY_FIELDS = ['nativeModelId', 'kind', 'canonicalModelId', 'status', 'harnessVersions', 'observed', 'verified', 'summary', 'useWhen', 'sources'];
const KINDS = ['exact', 'alias', 'unknown'];
const STATUSES = ['active', 'deprecated', 'removed', 'unknown'];
const OBSERVATION_METHODS = ['acp-catalog', 'cli-catalog'];
const METHODS = ['acp-probe-native-record', 'provider-documentation'];
const HARNESS = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const CANONICAL = /^[a-z0-9-]+\/[A-Za-z0-9._-]+$/;
const VERSION = /^[0-9]+(?:\.[0-9]+){1,3}(?:-[0-9A-Za-z.]+)?$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const validDate = x => typeof x === 'string' && DATE.test(x) && !Number.isNaN(Date.parse(x)) && new Date(x).toISOString().slice(0, 10) === x;
const publicUrl = x => {
  if (typeof x !== 'string' || /\s/.test(x)) return false;
  try { const u = new URL(x); return u.protocol === 'https:' && !u.username && !u.password && !u.search && !['localhost', '127.0.0.1', '[::1]'].includes(u.hostname); } catch { return false; }
};
const LOCAL_EVIDENCE = /^\.\.\/docs\/evidence\/[a-z0-9][a-z0-9-]*\.md$/;
const validSource = x => typeof x === 'string' && (LOCAL_EVIDENCE.test(x) || publicUrl(x));
// Public data must never carry account identities.
const PRIVATE = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/;

const text = (x, max) => typeof x === 'string' && x.trim().length > 0 && x.length <= max && !/[\u0000-\u001f\u007f]/.test(x);

export function validateHarnessFile(name, doc, {today = new Date().toISOString().slice(0, 10)} = {}) {
  const errors = [];
  const fail = (where, msg) => errors.push(`${name}${where}: ${msg}`);
  if (!doc || typeof doc !== 'object' || Array.isArray(doc)) return [`${name}: not an object`];
  if (Object.keys(doc).sort().join() !== 'entries,harness') fail('', 'only "harness" and "entries" are allowed');
  if (!HARNESS.test(doc.harness ?? '')) fail('', 'invalid harness id');
  if (basename(name, '.json') !== doc.harness) fail('', 'file name must equal harness id');
  if (!Array.isArray(doc.entries)) return [...errors, `${name}: entries must be an array`];
  const seen = new Set();
  const kindsById = new Map();
  doc.entries.forEach((e, i) => {
    const at = `[${i}]`;
    if (!e || typeof e !== 'object' || Array.isArray(e)) return fail(at, 'not an object');
    const extra = Object.keys(e).filter(k => !ENTRY_FIELDS.includes(k));
    const missing = ENTRY_FIELDS.filter(k => !Object.hasOwn(e, k));
    if (extra.length) fail(at, `unknown fields: ${extra.join(', ')}`);
    if (missing.length) fail(at, `missing fields: ${missing.join(', ')}`);
    if (!text(e.nativeModelId, 256)) fail(at, 'invalid nativeModelId');
    else if (Array.isArray(e.harnessVersions)) {
      const key = JSON.stringify([e.nativeModelId, e.harnessVersions[0] ?? null]);
      if (seen.has(key)) fail(at, 'duplicate nativeModelId/version');
      else seen.add(key);
    }
    if (!KINDS.includes(e.kind)) fail(at, 'kind must be exact, alias or unknown');
    if (typeof e.nativeModelId === 'string') {
      const kinds = kindsById.get(e.nativeModelId) ?? new Set();
      kinds.add(e.kind); kindsById.set(e.nativeModelId, kinds);
      if (kinds.has('alias') && kinds.has('exact')) fail(at, 'an alias cannot also be exact across versions');
    }
    if (!STATUSES.includes(e.status)) fail(at, 'invalid status');
    if (e.kind === 'alias' && e.canonicalModelId !== null) fail(at, 'an alias never maps to an exact canonical model');
    if (e.kind === 'unknown' && e.canonicalModelId !== null) fail(at, 'unknown identity must have null canonicalModelId');
    if (e.kind !== 'exact' && e.verified !== null) fail(at, 'non-exact entries must have null verification');
    if (e.kind === 'exact') {
      if (typeof e.canonicalModelId !== 'string' || !CANONICAL.test(e.canonicalModelId)) fail(at, 'exact entries need a provider/model canonicalModelId');
      if (!e.verified) fail(at, 'exact entries need verification evidence');
    }
    if (e.observed !== null && e.observed !== undefined) {
      const o = e.observed;
      if (typeof o !== 'object' || Array.isArray(o) || Object.keys(o).sort().join() !== 'date,method,source') fail(at, 'observed must be {date, method, source}');
      else {
        if (!validDate(o.date) || o.date > today) fail(at, 'invalid observed.date');
        if (!OBSERVATION_METHODS.includes(o.method)) fail(at, 'invalid observed.method');
        if (!validSource(o.source) || !Array.isArray(e.sources) || !e.sources.includes(o.source)) fail(at, 'observed.source must be included in sources');
        if (!Array.isArray(e.harnessVersions) || e.harnessVersions.length !== 1) fail(at, 'observed requires a specific harness version');
      }
    }
    if (e.verified !== null && e.verified !== undefined) {
      const v = e.verified;
      if (typeof v !== 'object' || Object.keys(v).sort().join() !== 'date,method') fail(at, 'verified must be {date, method}');
      else {
        if (!validDate(v.date) || v.date > today) fail(at, 'invalid verified.date');
        if (!METHODS.includes(v.method)) fail(at, `verified.method must be one of ${METHODS.join(', ')}`);
      }
    }
    if (!Array.isArray(e.harnessVersions) || e.harnessVersions.length > 1 || !e.harnessVersions.every(x => typeof x === 'string' && VERSION.test(x))) fail(at, 'harnessVersions must contain at most one exact version');
    else if (!e.harnessVersions.length && (e.kind === 'exact' || e.status !== 'unknown')) fail(at, 'unscoped entries must be non-exact with unknown status');
    if (!text(e.summary, 280)) fail(at, 'summary required (max 280)');
    if (!text(e.useWhen, 280)) fail(at, 'useWhen required (max 280)');
    if (!Array.isArray(e.sources) || !e.sources.length || !e.sources.every(validSource)) fail(at, 'sources must be clean public HTTPS URLs or local evidence links');
    if (PRIVATE.test(JSON.stringify(e))) fail(at, 'looks like it contains an email address');
  });
  return errors;
}

export function checkEvidenceFiles(docs, dir) {
  const errors = [];
  for (const [name, doc] of docs) for (const e of doc.entries ?? []) for (const s of e.sources ?? []) {
    if (!LOCAL_EVIDENCE.test(s)) continue;
    try { if (!lstatSync(join(dir,s)).isFile()) throw new Error('not a file'); }
    catch { errors.push(`${name}: missing local evidence ${s}`); }
  }
  return errors;
}

export async function checkCanonicalIds(docs, fetchImpl = fetch, {guidanceModelIds = []} = {}) {
  const res = await fetchImpl(UPSTREAM_CATALOG_URL, {signal: AbortSignal.timeout(15000)});
  if (!res.ok) throw new Error(`models.dev HTTP ${res.status}`);
  const known = canonicalIndex(await res.json());
  const errors = [];
  for (const [name, doc] of docs) for (const e of doc.entries ?? []) {
    if (e.kind === 'exact' && !known.has(e.canonicalModelId)) errors.push(`${name}: ${e.canonicalModelId} not found on models.dev`);
  }
  for (const id of guidanceModelIds) if (!known.has(id)) errors.push(`guidance: ${id} not found on models.dev`);
  return errors;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const dir = fileURLToPath(new URL('../data/', import.meta.url));
  const docs = readdirSync(dir).filter(f => f.endsWith('.json')).sort().map(f => [f, JSON.parse(readFileSync(join(dir, f), 'utf8'))]);
  const errors = docs.flatMap(([f, d]) => validateHarnessFile(f, d));
  if (!errors.length) errors.push(...checkEvidenceFiles(docs, dir));
  const guidance = JSON.parse(readFileSync(new URL('../guidance.json', import.meta.url), 'utf8'));
  errors.push(...validateGuidance(guidance));
  if (!errors.length) errors.push(...coverageErrors({agents:Object.fromEntries(docs.map(([, d]) => [d.harness, d])), modelGuidance:guidance.models}, JSON.parse(readFileSync(new URL('../knowledge/guidance-gaps.json', import.meta.url), 'utf8'))));
  if (process.argv.includes('--online') && !errors.length) {
    try {
      errors.push(...await checkCanonicalIds(docs, fetch, {guidanceModelIds:Object.keys(guidance.models)}));
      if (!errors.length) console.log(`models.dev reachable; ${docs.flatMap(([, d]) => d.entries).filter(e => e.kind === 'exact').length} exact mappings and ${Object.keys(guidance.models).length} guidance model IDs checked`);
    }
    catch { console.error('BLOCKED: models.dev online validation unavailable'); process.exitCode = 1; }
  }
  for (const e of errors) console.error(e);
  const count = docs.reduce((n, [, d]) => n + (d.entries?.length ?? 0), 0);
  if (errors.length) { console.log(`FAIL: ${errors.length} error(s)`); process.exitCode = 1; }
  else if (!process.exitCode) console.log(`OK: ${docs.length} harnesses, ${count} entries`);
}
