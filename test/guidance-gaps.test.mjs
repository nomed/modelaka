import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {coverageErrors,coverageKey,guidanceCoverage,validateGaps} from '../knowledge/coverage.mjs';
import {qualityMarkup} from '../explorer/view.mjs';
const read=p=>JSON.parse(readFileSync(new URL('../'+p,import.meta.url)));
const catalog=read('api.json'),gaps=read('knowledge/guidance-gaps.json'),today='2026-12-28';
const row=(nativeModelId,extra={})=>({...structuredClone(catalog.agents['claude-code'].entries.find(e=>e.kind==='unknown')),nativeModelId,...extra});
const change=(target,edit)=>{const copy=structuredClone(target);edit(copy);return copy;};

test('every listed model has guidance or a declared reason',()=>{
  assert.deepEqual(coverageErrors(catalog,gaps,{today}),[]);
});
test('a new model without guidance fails until it is guided or declared',()=>{
  const added=change(catalog,c=>c.agents['claude-code'].entries.push(row('claude-new-9')));
  assert.match(coverageErrors(added,gaps,{today}).join(),/claude-new-9 \(claude-code\): no guidance/);
  const alias=change(catalog,c=>c.agents['claude-code'].entries.push(row('newest',{kind:'alias'})));
  assert.match(coverageErrors(alias,gaps,{today}).join(),/newest \(claude-code\)/);
  const dropped=change(catalog,c=>delete c.modelGuidance['anthropic/claude-fable-5-2']);
  assert.match(coverageErrors(dropped,gaps,{today}).join(),/claude-fable-5-2/);
});
test('declarations that no longer apply fail',()=>{
  const guided=change(catalog,c=>c.modelGuidance['openai/gpt-5.3-codex']=c.modelGuidance['openai/gpt-5.4']);
  assert.match(coverageErrors(guided,gaps,{today}).join(),/gpt-5\.3-codex: declared/);
  assert.match(coverageErrors(catalog,change(gaps,g=>g.selectors[0].names.push('gone')),{today}).join(),/gone: declared/);
  for(const edit of [c=>c.agents.aider.entries.push(row('new',{harnessVersions:['0.86.0']})),c=>c.agents.aider.entries[0].harnessVersions=['0.87.0'],c=>c.agents.aider.entries[0].nativeModelId='swapped/model'])
    assert.match(coverageErrors(change(catalog,edit),gaps,{today}).join(),/aider: version or list of names changed/);
});
test('invalid declarations are rejected',()=>{
  for(const edit of [g=>g.version=2,g=>g.models[0].reason='because',g=>g.models[0].note='',g=>g.models[0].reviewedOn='2027-01-01',g=>g.models[0].source='http://example.com',g=>g.models.push(g.models[0]),g=>g.models[0].extra=1,g=>g.agents[0].entries=0,g=>g.agents[0].listDigest='x',g=>g.selectors[0].names=[],g=>g.models.push(null)])
    assert.notDeepEqual(validateGaps(change(gaps,edit),{today}),[]);
});
test('names are normalised only for comparison',()=>{
  assert.equal(coverageKey('GPT-5.6 Luna'),coverageKey('gpt-5.6-luna'));
  const other=change(catalog,c=>c.agents['claude-code'].entries.push(row('othervendor/gpt-5.5')));
  assert.match(coverageErrors(other,gaps,{today}).join(),/othervendor\/gpt-5\.5 \(claude-code\): no guidance/);
  assert.equal(coverageKey('claude-haiku-4.5'),'claude-haiku-4-5');
  assert.notEqual(coverageKey('GPT-6'),coverageKey('gpt-6-sol'));
});
test('the page names each model without guidance in both languages',()=>{
  const c=guidanceCoverage(catalog,gaps);
  for(const [locale,title,none] of [['en','Models without guidance','no reason recorded'],['it','Modelli senza indicazioni','nessun motivo registrato']]){
    const html=qualityMarkup(locale,catalog,today,gaps);
    assert.ok(html.includes(title));for(const m of c.models)assert.ok(html.includes('<h4>'+m.modelId+'</h4>'),m.modelId);
    assert.ok(!html.includes(none)&&!html.includes('undefined'));
    const added=change(catalog,x=>x.agents['claude-code'].entries.push(row('claude-new-9')));
    assert.ok(qualityMarkup(locale,added,today,gaps).includes(none));
  }
});
test('an imported catalog gets no site reasons and a coverage failure keeps the metrics',()=>{
 const imported=qualityMarkup('en',catalog,'2026-12-28',false);
 assert.match(imported,/class="metrics"/);assert.doesNotMatch(imported,/Models without guidance|unavailable/);
 const broken={...catalog,agents:{x:{entries:null}}};
 const html=qualityMarkup('en',broken,'2026-12-28',gaps);
 assert.match(html,/class="metrics"/);assert.match(html,/list of models without guidance is unavailable/);
});
