import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import {validateHarnessFile, checkCanonicalIds, checkEvidenceFiles} from '../scripts/validate.mjs';

const seed = () => ({harness:'fixture',entries:[{
  nativeModelId:'model[high]',kind:'exact',canonicalModelId:'example/model',
  status:'active',harnessVersions:['1.0.0'],observed:null,verified:{date:'2026-01-01',method:'provider-documentation'},
  summary:'Synthetic fixture.',useWhen:'Test only.',sources:['https://example.com/docs']
}]});
const check = doc => validateHarnessFile('fixture.json',doc,{today:'2026-12-31'});
const mutate = (fields) => {const d=seed();Object.assign(d.entries[0],fields);return check(d).join();};

test('all catalog data is valid', () => {
  const dir=new URL('../data/',import.meta.url);
  for(const name of readdirSync(dir).filter(x=>x.endsWith('.json'))) {
    assert.deepEqual(validateHarnessFile(name,JSON.parse(readFileSync(new URL(name,dir),'utf8'))),[]);
  }
});
test('synthetic exact row and distinct versions are valid',()=>{
  const d=seed();d.entries.push({...d.entries[0],harnessVersions:['1.0.1']});assert.deepEqual(check(d),[]);
});
test('version coverage is not shared',()=>{
  assert.match(mutate({harnessVersions:['1.0.0','1.0.1']}),/at most one/);
  assert.match(mutate({harnessVersions:['1.x']}),/exact version/);
  assert.match(mutate({harnessVersions:[1.2]}),/exact version/);
  assert.match(mutate({harnessVersions:[]}),/unscoped/);
});
test('same native ID and version cannot conflict',()=>{
  const d=seed();d.entries.push({...d.entries[0],canonicalModelId:'example/other'});assert.match(check(d).join(),/duplicate nativeModelId\/version/);
});
test('aliases and unknowns never carry canonical IDs or verification',()=>{
  for(const kind of ['alias','unknown']){
    assert.match(mutate({kind}),/canonical model|canonicalModelId/);
    assert.match(mutate({kind,canonicalModelId:null}),/null verification/);
    assert.equal(mutate({kind,canonicalModelId:null,verified:null}),'');
    assert.equal(mutate({kind,canonicalModelId:null,verified:null,harnessVersions:[],status:'unknown'}),'');
    assert.match(mutate({kind,canonicalModelId:null,verified:null,harnessVersions:[]}),/unscoped/);
  }
});
test('exact verification mandatory',()=>assert.match(mutate({verified:null}),/need verification evidence/));
test('date is real and not future',()=>{
  for(const date of ['2027-01-01','2026-02-30','2026-01-00']) assert.match(mutate({verified:{date,method:'provider-documentation'}}),/invalid verified.date/);
});
test('unknown fields and emails rejected',()=>{
  assert.match(mutate({accountId:'x'}),/unknown fields/);
  assert.match(mutate({verified:{date:'2026-01-01',method:'provider-documentation',sessionId:'x'}}),/verified must be/);
  assert.match(mutate({summary:'someone@example.com'}),/email/);
});
test('source URLs reject credentials, queries and non-HTTPS',()=>{
  for(const source of ['https://user:pass@example.com','https://example.com/?token=x','http://example.com','https://localhost/a']) assert.match(mutate({sources:[source]}),/clean public HTTPS/);
});
test('file name must match harness',()=>assert.match(validateHarnessFile('other.json',seed()).join(),/file name/));
test('online canonical check uses exact keys only and ignores unresolved rows',async()=>{
  const d=seed();d.entries.push({...d.entries[0],kind:'unknown',canonicalModelId:null,verified:null});
  const docs=[['fixture.json',d]];
  assert.deepEqual(await checkCanonicalIds(docs,async()=>({ok:true,json:async()=>({models:{'example/model':{id:'example/model'}},providers:{}})})),[]);
  assert.deepEqual(await checkCanonicalIds(docs,async()=>({ok:true,json:async()=>({models:{'example/other':{id:'example/other'}},providers:{example:{models:{model:{canonical_model_id:'example/other'}}}}})})),['fixture.json: example/model not found on models.dev']);
  await assert.rejects(checkCanonicalIds(docs,async()=>({ok:false,status:503})),/HTTP 503/);
  await assert.rejects(checkCanonicalIds(docs,async()=>({ok:true,json:async()=>({models:{},providers:{}})})),/empty model catalog/);
});

test('observed is independent of verification and needs exact scope and a source',()=>{
  const o={date:'2026-12-07',method:'acp-catalog',source:'https://example.com/docs'};
  const candidate={kind:'unknown',canonicalModelId:null,verified:null,observed:o,status:'unknown'};
  assert.equal(mutate(candidate),'');
  assert.match(mutate({...candidate,harnessVersions:[]}),/observed requires/);
  assert.match(mutate({...candidate,observed:{...o,source:'https://example.com/missing'}}),/observed.source/);
  assert.match(mutate({...candidate,observed:{...o,date:'2026-02-30'}}),/invalid observed.date/);
  assert.match(mutate({...candidate,observed:{...o,method:'probe'}}),/invalid observed.method/);
  assert.match(mutate({...candidate,observed:{...o,sessionId:'x'}}),/observed must be/);
});
test('alias cannot become an exact mapping merely by adding a version',()=>{
  const d=seed();d.entries.push({...d.entries[0],kind:'alias',canonicalModelId:null,verified:null,harnessVersions:['1.0.1']});
  assert.match(check(d).join(),/alias cannot also be exact/);
});
test('local evidence links are constrained and must exist',()=>{
  const d=seed(), dir=new URL('../data/',import.meta.url);
  const e=d.entries[0];e.sources=['../docs/evidence/2026-12-07-acp-catalog.md'];
  assert.deepEqual(check(d),[]);
  assert.deepEqual(checkEvidenceFiles([['fixture.json',d]],decodeURIComponent(dir.pathname)),[]);
  e.sources=['../docs/evidence/missing.md'];
  assert.match(checkEvidenceFiles([['fixture.json',d]],decodeURIComponent(dir.pathname)).join(),/missing local evidence/);
  assert.match(mutate({sources:['../docs/evidence/../../private.md']}),/sources must be/);
});

test('provider offering IDs are not canonical IDs and malformed upstream keys fail closed',async()=>{
  const fake=async url=>{
    assert.equal(url,'https://models.dev/catalog.json');
    return {ok:true,json:async()=>({models:{'example/model':{id:'example/model'}},providers:{copilot:{models:{model:{canonical_model_id:'example/model'}}}}})};
  };
  const d=seed();d.entries[0].canonicalModelId='copilot/model';
  assert.deepEqual(await checkCanonicalIds([['fixture.json',d]],fake),['fixture.json: copilot/model not found on models.dev']);
  await assert.rejects(checkCanonicalIds([],async()=>({ok:true,json:async()=>({models:{'example/model':{id:'example/other'}},providers:{}})})),/invalid models.dev canonical model/);
  await assert.rejects(checkCanonicalIds([],async()=>({ok:true,json:async()=>({example:{models:{model:{}}}})})),/invalid models.dev combined catalog/);
});
