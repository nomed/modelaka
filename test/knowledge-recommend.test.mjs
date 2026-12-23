import test from 'node:test';
import assert from 'node:assert/strict';
import {recommend} from '../knowledge/recommend.mjs';
const guidance=(task,complexity='standard',priority='balanced')=>({task,complexity,priority,rationale:'Fixture'});
const catalog={schemaVersion:1,taskTypes:{testing:'Test',debugging:'Debug',review:'Review'},modelGuidance:{'lab/a':{recommendations:[guidance('testing')],sources:['https://example.org/a']},'lab/b':{recommendations:[guidance('debugging')],sources:['https://example.org/b']}},agents:{cli:{entries:[{kind:'exact',verified:{method:'provider-documentation'},status:'active',canonicalModelId:'lab/a',nativeModelId:'A',harnessVersions:['1.0.0'],sources:[]},{kind:'unknown',verified:null,status:'active',canonicalModelId:null,nativeModelId:'a',harnessVersions:['2.0.0']}]}}};
const query={task:'testing',complexity:'standard',priority:'balanced'};
const profiles={mode:'live',baseline:{receiptId:'r',evidenceId:'e'},sourceStatus:{freshness:'fresh',condition:'ok'},processing:{pendingDelta:0,pendingExtraction:0,ambiguous:0},profiles:[{canonicalModelId:'lab/a',presence:'source-present',fields:[{predicate:'limit.context',value:100,unit:'tokens',state:'reported',evidenceId:'e'}],capabilities:{tools:{state:'source-reported',value:true},reasoning:{state:'conflict',value:null}}}]};
test('exact guidance is retained, no ranking or execution entitlement',()=>{
 const r=recommend(catalog,query);assert.equal(r.exact.length,1);assert.equal(r.related.length,0);assert.equal(r.exact[0].verifiedBindings.length,1);assert.equal(r.automaticExecutionEligible,false);assert.equal(r.ranked,false);
});
test('fallback never crosses task; empty and all cases explicit',()=>{
 const r=recommend(catalog,{...query,priority:'quality'});assert.equal(r.exact.length,0);assert.equal(r.related[0].match,'same-task-outside-filters');assert.equal(r.related[0].canonicalModelId,'lab/a');assert.equal(recommend(catalog,{task:'review'}).state,'no-guidance');assert.equal(recommend(catalog,{task:'all'}).exact.length,2);
});
test('exact agent version only; textual overlap not a binding',()=>{
 const r=recommend(catalog,query,{agent:{harness:'cli',version:'2.0.0'}});assert.equal(r.exact[0].verifiedBindings.length,0);assert.equal(r.exact[0].accessState,'not-checked');assert.equal(r.exact[0].automaticExecutionEligible,false);
});
test('reported match, mismatch, conflict and unknown remain distinct',()=>{
 const opts={profiles,requirements:{tools:true,reasoning:true,minContextTokens:200}};const c=recommend(catalog,query,opts).exact[0];assert.deepEqual(c.capabilityChecks.map(x=>x.outcome),['source-reports-match','conflict','source-reports-mismatch']);assert.equal(c.capabilityState,'source-reported-mismatch');assert.equal(recommend(catalog,query,{requirements:{tools:true}}).exact[0].capabilityState,'unresolved');
});
test('stale, fixture or pending profiles cannot satisfy requested requirements',()=>{
 for(const p of [{...profiles,mode:'fixture'},{...profiles,sourceStatus:{freshness:'stale',condition:'ok'}},{...profiles,processing:{...profiles.processing,pendingDelta:1}}])assert.equal(recommend(catalog,query,{profiles:p,requirements:{tools:true}}).exact[0].capabilityChecks[0].outcome,'review-required');
});
test('benchmark leads only with same snapshot and never ranked',()=>{
 const benchmarks={mode:'live',baseline:profiles.baseline,records:[{modelId:'lab/a',score:80,comparisonEligible:false},{modelId:'lab/a',score:99,comparisonEligible:true}]};assert.equal(recommend(catalog,query,{profiles,benchmarks}).exact[0].benchmarkLeads.length,1);assert.equal(recommend(catalog,query,{profiles,benchmarks:{...benchmarks,mode:'fixture'}}).exact[0].benchmarkLeads.length,0);
});
test('invalid filters and requirements reject rather than silently broaden',()=>{
 assert.throws(()=>recommend(catalog,{...query,typo:true}),/query/);assert.throws(()=>recommend(catalog,query,{requirements:{minContextTokens:0}}),/context/);assert.throws(()=>recommend(catalog,query,{requirements:{tools:false}}),/true/);assert.throws(()=>recommend(catalog,query,{agent:{harness:'cli'}}),/scope/);
});
