import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {compareCandidates} from '../knowledge/compare.mjs';
const catalog=JSON.parse(readFileSync(new URL('../api.json',import.meta.url),'utf8'));
const query={task:'feature-implementation',complexity:'complex',priority:'quality'};
const opts={asOf:'2026-12-27'};
test('cross-provider candidates retain evidence without inventing measured superiority',()=>{
 const r=compareCandidates(catalog,query,opts);
 assert.ok(r.exact.some(c=>c.canonicalModelId==='anthropic/claude-opus-5-6'));
 assert.ok(r.exact.some(c=>c.canonicalModelId==='openai/gpt-6.3-astra'));
 assert.equal(r.decision,'abstain-from-ranking');
 assert.equal(r.ranked,false);
 assert.equal(r.entitlementChecked,false);
 for(const c of r.exact){
  assert.equal(c.measuredQuality,null);
  assert.equal(c.costPerAcceptedResult,null);
  assert.equal(c.comparisonEligible,false);
  assert.ok(c.comparisonBlockers.includes('matched-workload-measurements-missing'));
 }
});
test('historical profile-only guidance is visible but flagged',()=>{
 const r=compareCandidates(catalog,{task:'architecture',complexity:'complex',priority:'quality'},opts);
 const c=r.exact.find(c=>c.canonicalModelId==='openai/gpt-6.2-astra');
 assert.ok(c);
 assert.equal(c.guidanceQuality.claimLinked,false);
 assert.ok(c.comparisonBlockers.includes('claim-provenance-incomplete'));
});
test('old and future-dated guidance cannot satisfy review policy',()=>{
 for(const asOf of ['2027-03-01','2026-12-01']){
  const r=compareCandidates(catalog,query,{asOf});
  assert.ok(r.exact.every(c=>c.comparisonBlockers.includes('guidance-review-required')));
 }
});
test('exact workload required and unrelated cells never silently promoted',()=>{
 assert.throws(()=>compareCandidates(catalog,{...query,priority:'all'},opts));
 assert.throws(()=>compareCandidates(catalog,query,{asOf:'2026-02-30'}));
 assert.throws(()=>compareCandidates(catalog,query,{...opts,reviewWindowDays:0}));
 const r=compareCandidates(catalog,{task:'classification',complexity:'complex',priority:'quality'},opts);
 assert.equal(r.exact.length,0);
 assert.ok(r.related.length>0);
 assert.ok(r.related.every(c=>c.comparisonBlockers.includes('outside-exact-workload')));
});
test('comparison pins catalog content independent of object key order',()=>{
 const reordered=Object.fromEntries(Object.entries(catalog).reverse());
 const a=compareCandidates(catalog,query,opts),b=compareCandidates(reordered,query,opts);
 assert.equal(a.catalogDigest,b.catalogDigest);
 assert.deepEqual(a,b);
 const changed=structuredClone(catalog);changed.version='v99.0.0';
 assert.notEqual(a.catalogDigest,compareCandidates(changed,query,opts).catalogDigest);
});
