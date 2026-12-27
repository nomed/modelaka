import test from 'node:test';
import assert from 'node:assert/strict';
import {evaluationSummary} from '../knowledge/evaluation.mjs';
const h='a'.repeat(64);
const fixture=()=>({version:1,mode:'fixture',protocol:{id:'pilot',workloadDigest:h,rubricDigest:h,promptDigest:h,toolPolicyDigest:h,budgetDigest:h,replicates:['r1','r2','r3','r4','r5'],currency:'EUR'},configurations:['a','b'].map(id=>({id,modelId:'lab/'+id,modelRevision:'pinned',harness:'cli',harnessVersion:'1.0',effort:'medium'})),runs:['a','b'].flatMap(c=>Array.from({length:5},(_,i)=>({configurationId:c,replicateId:'r'+(i+1),receiptId:c+'-receipt-'+i,observedAt:'2026-12-27T00:00:00.000Z',outcome:i===4?'rejected':'accepted',reviewDigest:h,attempts:Array.from({length:i===0?2:1},(_,j)=>({id:c+'-attempt-'+i+'-'+j,durationMs:100,costMicros:200,inputTokens:10,outputTokens:2,cacheReadTokens:0}))})))});
test('all attempts including retries and failures contribute to accepted result cost',()=>{
 const r=evaluationSummary(fixture()),a=r.configurations[0];
 assert.equal(a.accepted,4);assert.equal(a.rejected,1);assert.equal(a.attempts,6);assert.equal(a.retries,1);
 assert.equal(a.totalCostMicros,1200);assert.equal(a.costPerAcceptedResultMicros,300);
 assert.equal(a.acceptanceRate,0.8);assert.ok(a.acceptanceWilson95[0]<0.8&&a.acceptanceWilson95[1]>0.8);
 assert.equal(r.matchedCohort,true);assert.equal(r.economicsReviewReady,false);assert.equal(r.ranked,false);
});
test('incomplete cohorts and missing cost cannot be promoted',()=>{
 const d=fixture();d.mode='reviewed-import';d.runs.pop();d.runs[0].attempts[0].costMicros=null;
 const r=evaluationSummary(d);assert.ok(r.blockers.includes('incomplete-cohort'));assert.ok(r.blockers.includes('cost-incomplete'));assert.equal(r.configurations[0].costPerAcceptedResultMicros,null);assert.equal(r.economicsReviewReady,false);
});
test('zero accepted results never yields zero or infinite cost per success',()=>{
 const d=fixture();d.runs.forEach(r=>r.outcome='error');const s=evaluationSummary(d);
 assert.ok(s.blockers.includes('zero-accepted-results'));assert.ok(s.configurations.every(c=>c.costPerAcceptedResultMicros===null));
});
test('duplicate receipts, attempts, configurations and unexpected replicates fail closed',()=>{
 for(const mutate of [d=>d.runs.push(d.runs[0]),d=>d.runs[1].attempts[0].id=d.runs[0].attempts[0].id,d=>d.configurations.push({...d.configurations[0],id:'c'}),d=>d.runs[0].replicateId='outside',d=>d.runs[0].attempts[0].costMicros=-1]){
  const d=fixture();mutate(d);assert.throws(()=>evaluationSummary(d));
 }
});
test('reviewed import is not independently verified or executable',()=>{
 const d=fixture();d.mode='reviewed-import';const r=evaluationSummary(d);
 assert.equal(r.economicsReviewReady,true);assert.equal(r.provenanceIndependentlyVerified,false);assert.equal(r.automaticExecutionEligible,false);
});
