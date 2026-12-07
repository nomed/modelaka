import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import {validateHarnessFile, checkCanonicalIds} from '../scripts/validate.mjs';

const seed = () => ({harness:'fixture',entries:[{
  nativeModelId:'model[high]',kind:'exact',canonicalModelId:'example/model',
  status:'active',harnessVersions:['1.0.0'],verified:{date:'2026-01-01',method:'provider-documentation'},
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
  assert.deepEqual(await checkCanonicalIds(docs,async()=>({ok:true,json:async()=>({example:{models:{model:{}}}})})),[]);
  assert.deepEqual(await checkCanonicalIds(docs,async()=>({ok:true,json:async()=>({})})),['fixture.json: example/model not found on models.dev']);
  await assert.rejects(checkCanonicalIds(docs,async()=>({ok:false,status:503})),/HTTP 503/);
});
