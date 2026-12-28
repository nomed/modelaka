import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildKnowledgeContract,verifyKnowledgeContract,knowledgeDigest} from '../knowledge/contract.mjs';
const read=p=>JSON.parse(readFileSync(new URL('../'+p,import.meta.url),'utf8'));
const c=read('api.json'),l=read('knowledge/lifecycle.json'),opts={asOf:'2026-12-28'};
test('K12 preserves catalog identity and canonical projections',()=>{
 const d=buildKnowledgeContract(c,l,opts);
 assert.deepEqual(verifyKnowledgeContract(JSON.parse(JSON.stringify(d))),d);
 const all=Object.values(c.modelGuidance).flatMap(p=>p.recommendations);
 assert.equal(d.quality.totals.claimLinked,all.filter(r=>r.evidence).length);
 assert.equal(d.quality.totals.recommendations,all.length);
 assert.equal(d.catalogIdentity.stage,'development-preview');
 assert.equal(d.boundaries.automaticExecutionEligible,false);
 assert.equal(d.boundaries.entitlementChecked,false);
});
test('tampering and unsupported versions are rejected even with recomputed digest',()=>{
 for(const mutate of [d=>d.quality.totals.claimLinked++,d=>d.boundaries.automaticExecutionEligible=true,d=>d.catalogIdentity.sourceCommit='a'.repeat(40),d=>d.lifecycle.models[0].facts.status.value='retired']){
  const d=buildKnowledgeContract(c,l,opts);mutate(d);
  assert.throws(()=>verifyKnowledgeContract(d),/digest/);
  delete d.digest;d.digest=knowledgeDigest(d);
  assert.throws(()=>verifyKnowledgeContract(d),/projection/);
 }
 const d=buildKnowledgeContract(c,l,opts);d.schemaVersion=2;
 assert.throws(()=>verifyKnowledgeContract(d),/Unsupported/);
});
test('release label does not imply authenticated release or entitlement',()=>{
 const release=structuredClone(c);
 release.version='v1.0.0';release.sourceCommit='a'.repeat(40);
 const link=s=>s.startsWith('docs/evidence/')?'https://github.com/nomed/modelaka/blob/'+release.sourceCommit+'/'+s:s;
 for(const a of Object.values(release.agents))for(const e of a.entries){e.sources=e.sources.map(link);if(e.observed)e.observed.source=link(e.observed.source);}
 assert.throws(()=>buildKnowledgeContract({...c,version:release.version,sourceCommit:release.sourceCommit},l,opts),/Invalid agent catalog/);
 const d=buildKnowledgeContract(release,l,opts);
 assert.equal(d.catalogIdentity.stage,'release-labelled');
 assert.equal(d.boundaries.releaseAuthenticityChecked,false);
 assert.deepEqual(verifyKnowledgeContract(d),d);
});
test('contract deterministic under object key reorder and rejects invalid dates',()=>{
 assert.deepEqual(buildKnowledgeContract(Object.fromEntries(Object.entries(c).reverse()),l,opts),buildKnowledgeContract(c,l,opts));
 assert.throws(()=>buildKnowledgeContract(c,l,{asOf:'2026-02-30'}));
});
