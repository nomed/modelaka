import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {discover} from '../scripts/discover.mjs';
import {validateGuidance} from '../scripts/guidance.mjs';

const read=name=>JSON.parse(readFileSync(new URL('../'+name,import.meta.url),'utf8'));
const guidance=read('guidance.json'), catalog=read('api.json');
const opus='anthropic/claude-opus-5-6', sonnet='anthropic/claude-sonnet-5-6';
test('Opus and Sonnet guidance remains attributable to vendor sources',()=>{
 assert.deepEqual(validateGuidance(guidance),[]);
 for(const id of [opus,sonnet]){
  const p=guidance.models[id];
  assert.equal(p.method,'vendor-guidance');
  assert.equal(p.reviewedOn,'2026-12-27');
  assert.ok(p.sources.includes('https://www.anthropic.com/claude-opus-5-6-and-sonnet-5-6'));
  assert.equal(p.recommendations.length,3);
  assert.deepEqual(catalog.modelGuidance[id].recommendations.map(r=>r.task).sort(),p.recommendations.map(r=>r.task).sort());
 }
});
test('complex quality coding and scoped efficient coding preserve distinct candidates',()=>{
 const complex=discover(catalog,{task:'feature-implementation',complexity:'complex',priority:'quality'});
 const efficient=discover(catalog,{task:'feature-implementation',complexity:'standard',priority:'efficiency'});
 assert.equal(complex.candidates.find(c=>c.canonicalModelId===opus).recommendations[0].reasoningEffort,'medium');
 assert.equal(efficient.candidates.find(c=>c.canonicalModelId===sonnet).recommendations[0].reasoningEffort,'low');
 assert.ok(!efficient.candidates.some(c=>c.canonicalModelId===opus));
 for(const result of [complex,efficient]){
  assert.equal(result.ranked,false);
  assert.equal(result.entitlementChecked,false);
 }
});
test('historical Opus guidance survives and observed selectors do not imply exact identity',()=>{
 assert.equal(guidance.models['anthropic/claude-opus-5-5'].recommendations.length,3);
 const result=discover(catalog,{task:'agentic-workflow',complexity:'complex',priority:'quality'});
 const candidate=result.candidates.find(c=>c.canonicalModelId===opus);
 assert.ok(candidate);
 for(const b of candidate.verifiedBindings)assert.ok(catalog.agents[b.harness].entries.some(e=>e.kind==='exact'&&e.verified&&e.canonicalModelId===opus&&e.nativeModelId===b.nativeModelId&&e.harnessVersions.length===1&&e.harnessVersions[0]===b.harnessVersion));
 const observed=catalog.agents['claude-code'].entries.find(e=>e.nativeModelId==='claude-opus-5-6'&&e.harnessVersions.includes('2.1.354'));
 assert.ok(observed);
 assert.equal(observed.kind,'unknown');
 assert.equal(observed.verified,null);
 assert.ok(!candidate.verifiedBindings.some(b=>b.harness==='claude-code'&&b.harnessVersion==='2.1.354'));
});

test('claim evidence is specific, bounded and never silently upgraded from profile evidence',()=>{
 for(const id of [opus,sonnet])for(const r of catalog.modelGuidance[id].recommendations){
  assert.equal(r.evidence.method,'vendor-guidance');
  assert.ok(catalog.modelGuidance[id].sources.includes(r.evidence.source));
  assert.ok(r.evidence.locator.length>0);
  assert.match(r.evidence.limitations,/no matched ART workload measurement/);
 }
 assert.ok(catalog.modelGuidance['anthropic/claude-opus-5-5'].recommendations.every(r=>r.evidence?.method==='vendor-guidance'));
 for(const mutate of [
  e=>{e.source='https://example.org/unreviewed';},
  e=>{e.method='operationally-validated';},
  e=>{e.locator='';},
  e=>{delete e.limitations;}
 ]){
  const copy=structuredClone(guidance);
  mutate(copy.models[opus].recommendations[0].evidence);
  assert.ok(validateGuidance(copy).some(e=>e.includes('recommendation evidence')));
 }
});
