import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {buildCatalog,serialize} from '../scripts/build-api.mjs';
import {validateGuidance} from '../scripts/guidance.mjs';
import {checkCanonicalIds} from '../scripts/validate.mjs';
const today='2026-12-07';
const source='https://example.com/guidance';
const guidance=()=>({taskTypes:{testing:'Write and run tests.'},models:{'example/model':{method:'vendor-guidance',reviewedOn:today,sources:[source],recommendations:[{task:'testing',complexity:'standard',priority:'balanced',reasoningEffort:'medium',rationale:'Consider for test work.'}]}}});
const evidence='../docs/evidence/sample.md';
const row=(nativeModelId,kind,canonicalModelId=null)=>({nativeModelId,kind,canonicalModelId,status:'unknown',harnessVersions:['1.0.0'],observed:{date:today,method:'acp-catalog',source:evidence},verified:kind==='exact'?{date:today,method:'provider-documentation'}:null,summary:'Synthetic fixture.',useWhen:'Test only.',sources:[evidence,source]});
const docs=()=>[['fixture.json',{harness:'fixture',entries:[row('model[high]','exact','example/model'),row('auto','alias'),row('candidate','unknown')]}]];
test('published catalog is deterministic and contains the full reviewable data',()=>{
  const d=docs(),g=guidance(),original=JSON.stringify([d,g]);
  const a=buildCatalog(d,g,{today});
  assert.equal(JSON.stringify([d,g]),original);
  d[0][1].entries.reverse();
  assert.equal(serialize(a),serialize(buildCatalog(d,g,{today})));
  assert.equal(a.schemaVersion,1);assert.equal(a.version,null);assert.equal(a.sourceCommit,null);
  assert.equal(a.agents.fixture.entries.find(e=>e.nativeModelId==='model[high]').canonicalModelId,'example/model');
  assert.equal(a.agents.fixture.entries.find(e=>e.nativeModelId==='auto').canonicalModelId,null);
  assert.equal(a.agents.fixture.entries.find(e=>e.nativeModelId==='candidate').verified,null);
  assert.equal(a.modelGuidance['example/model'].recommendations[0].task,'testing');
  assert.equal(a.agents.fixture.entries[0].observed.source,'docs/evidence/sample.md');
});
test('release has version, exact commit and immutable evidence links',()=>{
  const sha='a'.repeat(40),a=buildCatalog(docs(),guidance(),{version:'v0.1.0',sourceCommit:sha,today});
  assert.equal(a.version,'v0.1.0');assert.equal(a.sourceCommit,sha);
  assert.equal(a.agents.fixture.entries[0].observed.source,'https://github.com/nomed/modelaka/blob/'+sha+'/docs/evidence/sample.md');
  for(const options of [{version:'v0.1.0'},{sourceCommit:sha},{version:'latest',sourceCommit:sha},{version:'v01.1.0',sourceCommit:sha},{version:'v0.1.0',sourceCommit:'main'}]) assert.throws(()=>buildCatalog(docs(),guidance(),{...options,today}),/invalid release identity/);
});
test('invalid inputs and conflicting harnesses block the artifact',()=>{
  const d=docs();d.push(d[0]);assert.throws(()=>buildCatalog(d,guidance(),{today}),/duplicate harness/);
  const x=docs();x[0][1].entries[1].canonicalModelId='example/model';assert.throws(()=>buildCatalog(x,guidance(),{today}),/invalid harness/);
});
test('guidance rejects unknown fields, invented scores, unknown tasks and missing evidence',()=>{
  const mutate=fn=>{const g=guidance();fn(g,g.models['example/model'],g.models['example/model'].recommendations[0]);return validateGuidance(g,{today});};
  assert.deepEqual(validateGuidance(guidance(),{today}),[]);
  for(const fn of [
    (g,p,r)=>r.score=99,(g,p,r)=>r.task='missing',(g,p,r)=>r.priority='best',
    (g,p,r)=>r.reasoningEffort='guess',(g,p,r)=>p.sources=[],(g,p,r)=>p.sources=['https://example.com/?token=x'],
    (g,p,r)=>p.reviewedOn='2026-02-30',(g,p,r)=>p.reviewedOn='2026-12-08',
    (g,p,r)=>p.recommendations.push({...r}),(g,p,r)=>r.rationale='someone@example.com',
    (g,p,r)=>p.method='independent-evaluation',(g,p,r)=>p.accountId='private'
  ]) assert.ok(mutate(fn).length);
});
test('online validator also checks guidance IDs without inventing agent mappings',async()=>{
  const fake=async()=>({ok:true,json:async()=>({models:{'example/model':{id:'example/model'}},providers:{}})});
  assert.deepEqual(await checkCanonicalIds([],fake,{guidanceModelIds:['example/model']}),[]);
  assert.deepEqual(await checkCanonicalIds([],fake,{guidanceModelIds:['example/missing']}),['guidance: example/missing not found on models.dev']);
});
test('committed preview exactly matches reviewed sources',()=>{
  const dir=new URL('../data/',import.meta.url);
  const input=readdirSync(dir).filter(x=>x.endsWith('.json')).map(name=>[name,JSON.parse(readFileSync(new URL(name,dir),'utf8'))]);
  const g=JSON.parse(readFileSync(new URL('../guidance.json',import.meta.url),'utf8'));
  const releaseMetadata=JSON.parse(readFileSync(new URL('../release-metadata.json',import.meta.url),'utf8'));
  const api=buildCatalog(input,g,{releaseMetadata});
  assert.equal(readFileSync(new URL('../api.json',import.meta.url),'utf8'),serialize(api));
  assert.equal(Object.keys(api.agents).length,input.length);
  assert.equal(Object.keys(api.modelGuidance).length,Object.keys(g.models).length);
});
