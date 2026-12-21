// node examples/run-shadow.mjs /path/to/two
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { simulate } from './selection-shadow.mjs';

const root = pathToFileURL(resolve(process.argv[2]) + '/');
const router = await import(new URL('routing/shadow.mjs', root));
const read = url => JSON.parse(readFileSync(url, 'utf8'));
const input = read(new URL('scripts/routing/shadow-example.json', root));
input.snapshot = router.buildCapacitySnapshot(input.capacity);
input.nowMs = input.snapshot.asOfMs;
const query = {task:'testing', complexity:'standard', priority:'balanced'};
const catalog = {schemaVersion:1, taskTypes:{testing:'Test'}, agents:{demo:{entries:[]}}, modelGuidance:{}};
const offers = input.workers.map((w,i) => {
  const model = 'synthetic/' + w.id;
  w.model = model;
  catalog.modelGuidance[model] = {recommendations:[query]};
  catalog.agents.demo.entries.push({kind:'exact',status:'active',verified:{date:'2026-12-01'},
    harnessVersions:['1'],nativeModelId:w.id,canonicalModelId:model,sources:[]});
  return {workerId:w.id,provider:w.provider,model,harness:'demo',version:'1',selector:w.id,
    entitled:true,attempts:10,successes:i?8:9,totalCost:i?40:90,totalMs:i?800:1800};
});
input.request.allowedModels = offers.map(o=>o.model);
const run = (objective, rows=offers, data=catalog) => simulate(data,query,rows,input,router,objective);
for (const [objective,id] of Object.entries({quality:'a',speed:'b',efficiency:'b'})) {
  const result = run(objective);
  assert.equal(result.selectedWorkerId,id);
  console.log(objective,result.selectedWorkerId);
}
for (const patch of [{version:'2'},{entitled:false},{selector:'alias'},{successes:0}]) {
  assert.equal(run('quality',offers.map(o=>({...o,...patch}))).decision,'WAIT');
}
assert.equal(run('quality',offers,read(new URL('../api.json',import.meta.url))).decision,'WAIT');
// Replay a matched cohort through Two. All observations are synthetic.
const { profiles } = await import('./outcome-profiles.mjs');
const cohort = {scope:'demo',snapshot:'v1',currency:'EUR',window:'7d',
  rubric:'tests-v1',caseIds:['one','two','three']};
const records = offers.flatMap((o,i) => cohort.caseIds.map((caseId,j) => {
  const outcomeId = o.workerId + '-' + caseId;
  return {...o,...query,...cohort,caseId,outcomeId,evidence:'fixture-'+outcomeId,
    status: j === 2 ? (i ? 'regressed' : 'failed') : 'accepted',
    runs:[{id:outcomeId,cost:i?2:5,ms:100}]};
}));
records[3].runs.push({id:'retry',cost:12,ms:200});
const replay = () => profiles(query, offers, cohort, records);
const measured = replay();
assert.deepEqual(measured.map(p => [p.successes,p.regressions,p.retries,p.totalCost,p.totalMs]),
  [[2,0,0,15,300],[2,1,1,18,500]]);
assert.equal(run('efficiency',measured).selectedWorkerId,'a');
for (const patch of [{currency:'USD'},{task:'other'},{version:'other'},
  {evidence:''},{status:'pending'},{caseId:'two'},{outcomeId:records[1].outcomeId},
  {runs:[{id:'retry',cost:1,ms:1}]},{runs:[{id:'x',cost:null,ms:1}]}]) {
  const saved = records[0];
  records[0] = {...saved,...patch};
  assert.throws(replay,/inconsistent/);
  records[0] = saved;
}
assert.throws(() => profiles(query,offers,cohort,records.slice(1)),/inconsistent/);
console.log('Matched synthetic cohort: verified cost per outcome', measured.map(p => p.totalCost/p.successes));

assert.equal(run('balanced').selectedWorkerId,'b');
assert.equal(run('capacity').selectedWorkerId,'a');
const key = input.workers[0].bucketIds[0];
assert.equal(input.workers[1].bucketIds[0],key);
input.complexReserve = {[key]:35};
assert.equal(run('capacity').remainingFraction,0);
input.complexReserve[key] = 36;
for (const mode of ['balanced','capacity','quality','speed','efficiency']) {
  assert.equal(run(mode).decision,'WAIT');
}
query.complexity = 'complex';
assert.equal(run('capacity').remainingFraction,0.35);
input.request.demand[0].amount = 51;
assert.equal(run('capacity').decision,'WAIT');
input.request.demand[0].amount = 15;
query.complexity = 'standard';
input.complexReserve[key] = -1;
assert.equal(run('capacity').decision,'WAIT');
delete input.complexReserve;

// Separate synthetic seat with additional headroom overrides the slot preference.
const other = {...input.snapshot.buckets[0],id:'other',subscriptionId:'other',
  remaining:90,allocatable:80};
input.snapshot.buckets.push(other);
input.request.demand.push({...input.request.demand[0],bucketId:'other'});
Object.assign(input.workers[1],{subscriptionId:'other',bucketIds:['other']});
assert.equal(run('capacity').selectedWorkerId,'b');
input.complexReserve = {other:40};
assert.equal(run('capacity').selectedWorkerId,'a');
delete input.complexReserve;
input.workers[1].authorized = false;
assert.equal(run('efficiency').selectedWorkerId,'a');
input.workers[0].authorized = false;
assert.equal(run('quality').decision,'WAIT');
