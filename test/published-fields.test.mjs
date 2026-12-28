// Atlas API-02: finished files carry no account, access-right, credential or subscription fields.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync,readdirSync} from 'node:fs';
import {buildKnowledgeContract} from '../knowledge/contract.mjs';
const bytes=p=>readFileSync(new URL('../'+p,import.meta.url));
const read=p=>JSON.parse(bytes(p).toString('utf8'));
// No finished file uses a name containing "token" or ending in "key", so those are refused outright.
const forbidden=/account|entitle|credential|password|passwd|secret|token|keys?$|subscri|billing|e-?mail|access[-_ ]?(?:right|level|grant)|permission|authori[sz]ation|cookie|oauth|jwt|bearer|quota|^(?:plan|tier|seat)s?$/i;
function offending(value,path='$'){
  if(Array.isArray(value))return value.flatMap((v,i)=>offending(v,path+'['+i+']'));
  if(value===null||typeof value!=='object')return [];
  return Object.entries(value).flatMap(([k,v])=>[...(forbidden.test(k)?[path+'.'+k]:[]),...offending(v,path+'.'+k)]);
}
// The same flag is reported by the export and by its lifecycle section.
const flags=['$.boundaries.entitlementChecked','$.lifecycle.entitlementChecked'];
const knowledge=()=>buildKnowledgeContract(read('api.json'),read('knowledge/lifecycle.json'),{asOf:'2026-12-28'});
test('finished catalog has no account, access or credential field',()=>assert.deepEqual(offending(read('api.json')),[]));
test('committed inputs behind the published files have none either',()=>{
  const list=dir=>readdirSync(new URL('../'+dir,import.meta.url)).filter(f=>f.endsWith('.json')).map(f=>dir+f);
  for(const file of ['release-metadata.json','release-sources.json',...list('data/'),...list('knowledge/')])assert.deepEqual(offending(read(file)),[],file);
});
test('published v0.3.0 manifest has no account, access or credential field',()=>{
  const file='test/fixtures/release-v0.3.0-manifest.json';
  // Exact bytes of the published release asset.
  assert.equal(createHash('sha256').update(bytes(file)).digest('hex'),'2c24b67369b61dd9c5363df24cd38c928f4a797572629959219bee46c5170f53');
  assert.deepEqual(offending(read(file)),[]);
});
test('knowledge export allows only the flag stating that access was not checked',()=>{
  const d=knowledge();
  assert.deepEqual(offending(d).sort(),flags);
  assert.equal(d.boundaries.entitlementChecked,false);assert.equal(d.lifecycle.entitlementChecked,false);
});
test('any other such field is caught, at any depth',()=>{
  for(const key of ['account','accountId','entitlements','credentials','apiKey','api_key','accessToken','subscriptionPlan','billingId','email','password','clientSecret','permissions','authorization','cookie','oauthClient','plan','quota','accessKey','ghToken','sessionKey']){
    const d=knowledge();d.catalog.agents[Object.keys(d.catalog.agents)[0]].entries[0][key]='x';
    assert.equal(offending(d).filter(p=>!flags.includes(p)).length,1,key);
  }
});
