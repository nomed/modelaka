import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>JSON.parse(readFileSync(new URL('../'+p,import.meta.url),'utf8'));
const registry=read('knowledge/sources.json');
test('knowledge sources have unique identities, explicit authority, access and publication policy',()=>{
 assert.equal(registry.schemaVersion,1);
 assert.equal(registry.policy.default,'deny-until-qualified');
 const ids=new Set();
 for(const s of registry.sources){
  assert.match(s.id,/^[a-z0-9-]+$/);assert.ok(!ids.has(s.id));ids.add(s.id);
  for(const field of ['kind','authority','access','publication','stage','notes'])assert.ok(typeof s[field]==='string'&&s[field].length);
  assert.ok(['existing-contract','candidate'].includes(s.stage));
  if(s.cadenceHours===null)assert.equal(s.maxAgeHours,null);
  else {assert.ok(Number.isInteger(s.cadenceHours)&&s.cadenceHours>0);assert.ok(Number.isInteger(s.maxAgeHours)&&s.maxAgeHours>=s.cadenceHours);}
  if(s.locator.path)assert.ok(read(s.locator.path));
  if(s.locator.url)assert.equal(new URL(s.locator.url).protocol,'https:');
  if(['hold','restricted-internal-only'].includes(s.publication))assert.equal(s.stage,'candidate');
 }
 assert.ok(ids.has('models-dev'));assert.ok(ids.has('native-agent-catalog'));
});
test('existing registries are references, not duplicate mutable data',()=>{
 const map=Object.fromEntries(registry.sources.map(s=>[s.id,s]));
 assert.equal(map['npm-agent-releases'].locator.path,'release-sources.json');
 assert.equal(map['agent-release-notes'].locator.path,'release-sources.json');
 assert.equal(map['vendor-guidance-current'].locator.path,'guidance.json');
 assert.equal(map['artificial-analysis'].publication,'restricted-internal-only');
});
