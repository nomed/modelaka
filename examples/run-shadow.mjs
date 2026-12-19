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
input.workers[1].authorized = false;
assert.equal(run('efficiency').selectedWorkerId,'a');
input.workers[0].authorized = false;
assert.equal(run('quality').decision,'WAIT');
