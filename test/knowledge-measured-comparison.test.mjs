import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {compareCandidates} from '../knowledge/compare.mjs';
const catalog=JSON.parse(readFileSync(new URL('../api.json',import.meta.url),'utf8'));
const lifecycle=JSON.parse(readFileSync(new URL('../knowledge/lifecycle.json',import.meta.url),'utf8'));
const query={task:'feature-implementation',complexity:'complex',priority:'quality'};
const h='a'.repeat(64), asOf='2026-12-27';
const modelIds=['anthropic/claude-opus-5-6','openai/gpt-6.3-astra'];
function fixture(){
 const configurations=modelIds.map((modelId,i)=>({id:'c'+i,modelId,modelRevision:'fixture-revision',harness:'cli',harnessVersion:'1.0',effort:'medium'}));
 const protocol={id:'fixture',workloadDigest:h,rubricDigest:h,promptDigest:h,toolPolicyDigest:h,budgetDigest:h,replicates:['r1','r2','r3','r4','r5'],currency:'EUR'};
 const runs=configurations.flatMap(c=>protocol.replicates.map((replicateId,i)=>({configurationId:c.id,replicateId,receiptId:c.id+'-receipt-'+i,observedAt:'2026-12-27T00:00:00.000Z',outcome:i===4?'rejected':'accepted',reviewDigest:h,attempts:[{id:c.id+'-attempt-'+i,durationMs:100,costMicros:200,inputTokens:10,outputTokens:2,cacheReadTokens:0}]})));
 return {version:1,mode:'fixture',protocol,configurations,runs};
}
test('matched observations retain configuration, currency, costs and synthetic provenance',()=>{
 const evaluation=fixture(),r=compareCandidates(catalog,query,{asOf,evaluation,workload:evaluation.protocol,lifecycle});
 for(const id of modelIds){
  const c=r.exact.find(c=>c.canonicalModelId===id);
  assert.equal(c.observations.length,1);
  assert.equal(c.observations[0].costPerAcceptedResultMicros,250);
  assert.equal(c.observations[0].configuration.modelRevision,'fixture-revision');
  assert.ok(c.comparisonBlockers.includes('synthetic-fixture'));
  assert.equal(c.comparisonEligible,false);
  assert.equal(c.measuredQuality,null);
 }
 assert.equal(r.measurementContext.protocol.currency,'EUR');
 assert.equal(r.measurementContext.provenanceIndependentlyVerified,false);
 assert.equal(r.ranked,false);
 assert.equal(r.exact.find(c=>c.canonicalModelId===modelIds[0]).lifecycleStatus.value,'active');
 assert.equal(r.exact.find(c=>c.canonicalModelId===modelIds[1]).lifecycleStatus,null);
});
test('protocol mismatch, missing workload and future receipts fail closed',()=>{
 const evaluation=fixture();
 assert.throws(()=>compareCandidates(catalog,query,{asOf,evaluation}),/protocol/);
 assert.throws(()=>compareCandidates(catalog,query,{asOf,evaluation,workload:{...evaluation.protocol,rubricDigest:'b'.repeat(64)}}),/mismatch/);
 evaluation.runs[0].observedAt='2026-12-28T00:00:00.000Z';
 assert.throws(()=>compareCandidates(catalog,query,{asOf,evaluation,workload:evaluation.protocol}),/Future/);
});
test('observations cannot be attached to a different harness version',()=>{
 const evaluation=fixture(),r=compareCandidates(catalog,query,{asOf,evaluation,workload:evaluation.protocol,agent:{harness:'cli',version:'2.0'}});
 assert.ok(r.exact.every(c=>c.observations.length===0));
});
test('retired or conflicting lifecycle does not imply account entitlement',()=>{
 const doc=structuredClone(lifecycle),c=doc.claims.find(c=>c.modelId===modelIds[0]&&c.predicate==='status');
 doc.claims.push({...c,value:'retired',reviewedOn:'2026-12-28'});
 const r=compareCandidates(catalog,query,{asOf:'2026-12-28',lifecycle:doc});
 assert.ok(r.exact.find(c=>c.canonicalModelId===modelIds[0]).comparisonBlockers.includes('provider-reports-retired'));
 assert.equal(r.entitlementChecked,false);
 assert.equal(r.automaticExecutionEligible,false);
});
