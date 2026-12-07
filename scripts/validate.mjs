#!/usr/bin/env node
// Dependency-free validation of modelaka data files.
import {readFileSync, readdirSync} from 'node:fs';
import {join, basename} from 'node:path';
import {fileURLToPath} from 'node:url';

const ENTRY_FIELDS = ['nativeModelId', 'kind', 'canonicalModelId', 'status', 'harnessVersions', 'verified', 'summary', 'useWhen', 'sources'];
const KINDS = ['exact', 'alias'];
const STATUSES = ['active', 'deprecated', 'removed'];
const METHODS = ['acp-probe-native-record', 'provider-documentation'];
const HARNESS = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const CANONICAL = /^[a-z0-9-]+\/[A-Za-z0-9._-]+$/;
const VERSION = /^[0-9]+(?:\.[0-9]+){1,3}(?:-[0-9A-Za-z.]+)?$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;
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
  doc.entries.forEach((e, i) => {
    const at = `[${i}]`;
    if (!e || typeof e !== 'object') return fail(at, 'not an object');
    const extra = Object.keys(e).filter(k => !ENTRY_FIELDS.includes(k));
    const missing = ENTRY_FIELDS.filter(k => !Object.hasOwn(e, k));
    if (extra.length) fail(at, `unknown fields: ${extra.join(', ')}`);
    if (missing.length) fail(at, `missing fields: ${missing.join(', ')}`);
    if (!text(e.nativeModelId, 256)) fail(at, 'invalid nativeModelId');
    else if (seen.has(e.nativeModelId)) fail(at, `duplicate nativeModelId ${e.nativeModelId}`);
    else seen.add(e.nativeModelId);
    if (!KINDS.includes(e.kind)) fail(at, 'kind must be exact or alias');
    if (!STATUSES.includes(e.status)) fail(at, 'invalid status');
    if (e.kind === 'alias' && e.canonicalModelId !== null) fail(at, 'an alias never maps to an exact canonical model');
    if (e.kind === 'exact') {
      if (!CANONICAL.test(e.canonicalModelId ?? '')) fail(at, 'exact entries need a provider/model canonicalModelId');
      if (!e.verified) fail(at, 'exact entries need verification evidence');
    }
    if (e.verified !== null && e.verified !== undefined) {
      const v = e.verified;
      if (typeof v !== 'object' || Object.keys(v).sort().join() !== 'date,method') fail(at, 'verified must be {date, method}');
      else {
        if (!DATE.test(v.date) || Number.isNaN(Date.parse(v.date)) || v.date > today) fail(at, 'invalid verified.date');
        if (!METHODS.includes(v.method)) fail(at, `verified.method must be one of ${METHODS.join(', ')}`);
      }
    }
    if (!Array.isArray(e.harnessVersions) || !e.harnessVersions.length || !e.harnessVersions.every(x => VERSION.test(x)) || new Set(e.harnessVersions).size !== e.harnessVersions.length) fail(at, 'harnessVersions must be unique exact versions');
    if (!text(e.summary, 280)) fail(at, 'summary required (max 280)');
    if (!text(e.useWhen, 280)) fail(at, 'useWhen required (max 280)');
    if (!Array.isArray(e.sources) || !e.sources.length || !e.sources.every(s => typeof s === 'string' && /^https:\/\/\S+$/.test(s))) fail(at, 'sources must be https URLs');
    if (PRIVATE.test(JSON.stringify(e))) fail(at, 'looks like it contains an email address');
  });
  return errors;
}

export async function checkCanonicalIds(docs, fetchImpl = fetch) {
  const res = await fetchImpl('https://models.dev/api.json');
  if (!res.ok) throw new Error(`models.dev HTTP ${res.status}`);
  const api = await res.json();
  const known = new Set();
  for (const [provider, p] of Object.entries(api)) for (const id of Object.keys(p.models ?? {})) known.add(`${provider}/${id}`);
  const errors = [];
  for (const [name, doc] of docs) for (const e of doc.entries ?? []) {
    if (e.kind === 'exact' && !known.has(e.canonicalModelId)) errors.push(`${name}: ${e.canonicalModelId} not found on models.dev`);
  }
  return errors;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const dir = fileURLToPath(new URL('../data/', import.meta.url));
  const docs = readdirSync(dir).filter(f => f.endsWith('.json')).sort().map(f => [f, JSON.parse(readFileSync(join(dir, f), 'utf8'))]);
  const errors = docs.flatMap(([f, d]) => validateHarnessFile(f, d));
  if (process.argv.includes('--online') && !errors.length) errors.push(...await checkCanonicalIds(docs));
  for (const e of errors) console.error(e);
  const count = docs.reduce((n, [, d]) => n + (d.entries?.length ?? 0), 0);
  console.log(errors.length ? `FAIL: ${errors.length} error(s)` : `OK: ${docs.length} harnesses, ${count} entries`);
  process.exitCode = errors.length ? 1 : 0;
}
