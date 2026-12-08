import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {discover} from '../scripts/discover.mjs';
const catalog=JSON.parse(readFileSync(new URL('../api.json',import.meta.url),'utf8'));
test('model discovery spans Google, OpenAI and Anthropic without ranking or inferred availability',()=>{
  const result=discover(catalog,{task:'feature-implementation',complexity:'standard',priority:'balanced'});
  const ids=result.candidates.map(c=>c.canonicalModelId);
  for(const id of ['google/gemini-4-hydrogen','openai/gpt-6.2-sol','anthropic/claude-sonnet-5'])assert.ok(ids.includes(id),id);
  assert.deepEqual(ids,[...ids].sort());assert.equal(result.ranked,false);assert.equal(result.entitlementChecked,false);
  for(const c of result.candidates)for(const b of c.verifiedBindings)assert.ok(catalog.agents[b.harness].entries.some(e=>e.kind==='exact'&&e.verified&&e.status==='active'&&e.canonicalModelId===c.canonicalModelId&&e.nativeModelId===b.nativeModelId&&e.harnessVersions.length===1&&e.harnessVersions[0]===b.harnessVersion));
});
test('pending Copilot probe evidence does not become an exact binding',()=>{
  const result=discover(catalog,{task:'feature-implementation',complexity:'standard',priority:'balanced'});
  const sonnet=result.candidates.find(c=>c.canonicalModelId==='anthropic/claude-sonnet-5');
  for(const nativeModelId of ['claude-sonnet-5','gpt-6.2-sol']){
    const row=catalog.agents['copilot-cli'].entries.find(e=>e.nativeModelId===nativeModelId&&e.harnessVersions[0]==='1.0.121-2');
    assert.ok(row);assert.equal(row.kind,'unknown');assert.equal(row.canonicalModelId,null);assert.equal(row.verified,null);
  }
  assert.ok(!sonnet.verifiedBindings.some(b=>b.harness==='copilot-cli'&&b.harnessVersion==='1.0.121-2'));
});
