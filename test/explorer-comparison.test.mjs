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
test('lifecycle names models without claims instead of leaving them out',()=>{
 const p=lifecycleProjection(life,{asOf:'2026-12-28'}),ids=['anthropic/example-without-claims','other/example'];
 for(const [locale,none,outside] of [['en','No lifecycle claims','Outside this snapshot, which covers anthropic-api only'],['it','Nessuna dichiarazione','Fuori da questo snapshot, che copre solo anthropic-api']]){
  const html=lifecycleMarkup(locale,p,[...ids,p.models[0].modelId]),after=id=>html.split('<h3>'+id+'</h3>');
  for(const id of [...ids,...p.models.map(m=>m.modelId)])assert.equal(after(id).length,2);
  assert.ok(after(ids[0])[1].startsWith('<p class="detail">'+none));
  assert.ok(after(ids[1])[1].startsWith('<p class="detail">'+outside));
  assert.equal(html.split(none).length-1,1);
  assert.equal(html.split(outside).length-1,1);
 }
});
test('lifecycle shows earlier claims, newest first, apart from the current one',()=>{
 const id='anthropic/claude-opus-5-5',d=structuredClone(life),c=d.claims.find(c=>c.modelId===id&&c.predicate==='status');
 d.claims.push({...c,value:'deprecated',reviewedOn:'2026-12-28'},{...c,value:'active',reviewedOn:'2026-12-20'});
 for(const [locale,label,values] of [['en','Earlier claim',['Deprecated','Active legacy','Active']],['it','Dichiarazione precedente',['Deprecato','Attivo legacy','Attivo']]]){
  const html=lifecycleMarkup(locale,lifecycleProjection(d,{asOf:'2026-12-28'}));
  assert.match(html,new RegExp('<dd>'+values[0]+' · [^<]* · 2026-12-28 <a .*?</a></dd><dd class="muted">'+label+': '+values[1]+' · 2026-12-27 <a .*?</a></dd><dd class="muted">'+label+': '+values[2]+' · 2026-12-20 <a '));
  assert.equal(html.split(label).length-1,2);
 }
 assert.doesNotMatch(lifecycleMarkup('en',lifecycleProjection(life,{asOf:'2026-12-28'})),/Earlier claim/);
});
test('lifecycle does not call a confirmed claim replaced',()=>{
 const id='anthropic/claude-opus-5-5',d=structuredClone(life),c=d.claims.find(c=>c.modelId===id&&c.predicate==='status');
 d.claims.push({...c,reviewedOn:'2026-12-20'},{...c,value:'active',reviewedOn:'2026-12-10'},{...c,value:'active',reviewedOn:'2026-12-01'});
 const html=lifecycleMarkup('en',lifecycleProjection(d,{asOf:'2026-12-28'}));
 assert.equal(html.split('Earlier claim').length-1,1);
 assert.match(html,/Earlier claim: Active · 2026-12-10/);
});
