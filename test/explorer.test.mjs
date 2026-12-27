import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {catalogInfo,inventory,versionsFor,evidenceUrl} from '../explorer/catalog.mjs';
const c=JSON.parse(readFileSync(new URL('../api.json',import.meta.url),'utf8'));
test('counts and filters preserve catalog identities',()=>{
  const info=catalogInfo(c);
  assert.equal(info.entries,inventory(c).length);
  assert.equal(info.exact,inventory(c,{kind:'exact'}).filter(x=>x.entry.verified).length);
  assert.equal(info.agents,Object.keys(c.agents).length);
});
test('version filtering does not inherit mappings',()=>{
  const fixture={schemaVersion:1,taskTypes:{},modelGuidance:{},agents:{cli:{entries:[{nativeModelId:'model',kind:'exact',harnessVersions:['1.0.0'],verified:{date:'2026-01-01'}},{nativeModelId:'model',kind:'unknown',harnessVersions:['1.1.0']},{nativeModelId:'auto',kind:'alias',harnessVersions:[]}]}}};
  assert.equal(inventory(fixture,{agent:'cli',version:'1.1.0',kind:'exact'}).length,0);
  assert.equal(inventory(fixture,{agent:'cli',version:'unscoped'}).length,1);
  assert.deepEqual(versionsFor(fixture,'cli'),['1.0.0','1.1.0']);
  assert.equal(inventory(fixture,{search:'MODEL'}).length,2);
});
test('rejects unsupported schema and malformed agent entries',()=>{
  assert.throws(()=>catalogInfo({schemaVersion:2}));
  assert.throws(()=>catalogInfo({schemaVersion:1,agents:{cli:{entries:[{}]}},taskTypes:{},modelGuidance:{}}));
});
test('evidence links reject executable URLs and traversal',()=>{
  const base='https://example.org/explorer/app.mjs';
  assert.equal(evidenceUrl('javascript:alert(1)',null,base),null);
  assert.equal(evidenceUrl('https://user:pass@example.org/a',null,base),null);
  assert.equal(evidenceUrl('docs/evidence/../x.md',null,base),null);
  assert.equal(evidenceUrl('docs/evidence/a.md',null,base),'https://example.org/docs/evidence/a.md');
  assert.equal(evidenceUrl('docs/evidence/a.md','a'.repeat(40),base),'https://github.com/nomed/modelaka/blob/'+'a'.repeat(40)+'/docs/evidence/a.md');
});

test('individual provenance is validated while historical profile-only guidance stays compatible',()=>{
 const id='anthropic/claude-opus-5-6';
 assert.doesNotThrow(()=>catalogInfo(c));
 for(const mutate of [e=>e.source='javascript:alert(1)',e=>e.source='https://example.org/unreviewed',e=>e.method='operationally-validated',e=>delete e.limitations,e=>e.locator='']){
  const d=structuredClone(c);mutate(d.modelGuidance[id].recommendations[0].evidence);
  assert.throws(()=>catalogInfo(d),/Invalid recommendation evidence/);
 }
 const legacy=structuredClone(c);delete legacy.modelGuidance[id].recommendations[0].evidence;
 assert.doesNotThrow(()=>catalogInfo(legacy));
});
