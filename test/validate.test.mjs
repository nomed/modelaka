import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {validateHarnessFile, checkCanonicalIds} from '../scripts/validate.mjs';

const seed = () => JSON.parse(readFileSync(new URL('../data/copilot-cli.json', import.meta.url), 'utf8'));
const check = doc => validateHarnessFile('copilot-cli.json', doc, {today: '2026-12-31'});

test('seed data is valid', () => assert.deepEqual(check(seed()), []));
test('an alias cannot map to an exact model', () => {
  const d = seed(); Object.assign(d.entries[0], {kind: 'alias'});
  assert.match(check(d).join(), /alias never maps/);
});
test('an exact mapping needs verification evidence', () => {
  const d = seed(); d.entries[0].verified = null;
  assert.match(check(d).join(), /need verification evidence/);
});
test('unknown fields are rejected so private data cannot slip in', () => {
  const d = seed(); d.entries[0].accountId = 'x';
  assert.match(check(d).join(), /unknown fields: accountId/);
});
test('email addresses are rejected', () => {
  const d = seed(); d.entries[0].summary = 'verified by someone@example.com';
  assert.match(check(d).join(), /email/);
});
test('duplicate native IDs and future verification dates are rejected', () => {
  const d = seed(); d.entries.push({...d.entries[0]}); d.entries[1].verified = {date: '2027-01-01', method: 'acp-probe-native-record'};
  const errors = check(d).join();
  assert.match(errors, /duplicate nativeModelId/);
  assert.match(errors, /invalid verified.date/);
});
test('file name must match harness', () => assert.match(validateHarnessFile('claude-code.json', seed()).join(), /file name/));
test('canonical IDs must exist on models.dev', async () => {
  const fake = async () => ({ok: true, json: async () => ({anthropic: {models: {'claude-sonnet-5': {}}}})});
  const errors = await checkCanonicalIds([['copilot-cli.json', seed()]], fake);
  assert.deepEqual(errors, ['copilot-cli.json: openai/gpt-6.2-sol not found on models.dev']);
});
