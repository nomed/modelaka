import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {comparisonMarkup,lifecycleMarkup,lookup} from '../explorer/view.mjs';
import {lifecycleProjection} from '../knowledge/lifecycle.mjs';
const catalog=JSON.parse(readFileSync(new URL('../api.json',import.meta.url)));
const life=JSON.parse(readFileSync(new URL('../knowledge/lifecycle.json',import.meta.url)));
test('comparison preserves exact candidates and labels both locales',()=>{
 const r=lookup(catalog,{task:'feature-implementation',complexity:'complex',priority:'quality'});
 for(const locale of ['en','it']){
  const html=comparisonMarkup(locale,r);
  for(const c of r.candidates)assert.ok(html.includes(c.canonicalModelId));
  assert.match(html,/scope="row"/);
  assert.ok(html.includes(locale==='it'?'Filtri esatti':'Exact filters'));
  assert.ok(html.includes(locale==='it'?'Nessuna misurazione verificata':'No verified workload measurements'));
 }
});
test('related guidance is explicitly distinguished and empty results stay empty',()=>{
 const r=lookup(catalog,{task:'classification',complexity:'complex',priority:'quality'});
 assert.equal(r.match,'closest');
 assert.match(comparisonMarkup('en',r),/Related guidance/);
 assert.equal(comparisonMarkup('en',{candidates:[]}), '');
});
test('lifecycle preserves separate scope, dates and unknown facts',()=>{
 const p=lifecycleProjection(life,{asOf:'2026-12-27'});
 for(const locale of ['en','it']){
  const html=lifecycleMarkup(locale,p);
  assert.match(html,/anthropic-api/);
  assert.match(html,/2027-09-22/);
  assert.match(html,/claude-opus-5-6/);
  assert.ok(html.includes(locale==='it'?'Sconosciuto':'Unknown'));
  assert.ok(html.includes(locale==='it'?'Snapshot separato':'Separate site knowledge snapshot'));
 }
 assert.match(lifecycleMarkup('en',null),/snapshot unavailable/);
});
