import test from 'node:test';
import assert from 'node:assert/strict';
import { audit } from '../scripts/selection-audit.mjs';

function fixture(overrides = {}) {
  const row = { nativeModelId: 'demo', kind: 'unknown', status: 'unknown',
    harnessVersions: ['1'], sources: [], ...overrides };
  return { schemaVersion: 1, taskTypes: { testing: 'Test' },
    agents: { cli: { entries: [row] } },
    modelGuidance: { 'lab/demo': { recommendations: [
      { task: 'testing', complexity: 'standard', priority: 'quality' }
    ] } } };
}

test('matching names only populate the review queue', () => {
  const r = audit(fixture());
  assert.deepEqual([r.total,r.noGuidance,r.guidanceOnly,r.withBinding],[9,8,1,0]);
  assert.equal(r.review[0].overlappingCases, 1);
  assert.equal(r.entitlementChecked, false);
});
test('aliases, removed and unscoped selectors are excluded', () => {
  for (const change of [{kind:'alias'}, {status:'removed'}, {harnessVersions:[]}]) {
    assert.deepEqual(audit(fixture(change)).review, []);
  }
});
test('exact verified binding closes only the matching case', () => {
  const r = audit(fixture({kind:'exact',status:'active',verified:{date:'2026-12-01'},
    canonicalModelId:'lab/demo'}));
  assert.deepEqual([r.withBinding,r.guidanceOnly,r.noGuidance],[1,0,8]);
  assert.deepEqual(r.review, []);
});
