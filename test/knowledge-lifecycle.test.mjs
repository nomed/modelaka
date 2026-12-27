import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {validateLifecycle,lifecycleProjection} from '../knowledge/lifecycle.mjs';
const doc=JSON.parse(readFileSync(new URL('../knowledge/lifecycle.json',import.meta.url),'utf8'));
const opus='anthropic/claude-opus-5-5',next='anthropic/claude-opus-5-6';
const query=(d=doc,asOf='2026-12-27')=>lifecycleProjection(d,{asOf,modelIds:[opus,next,'anthropic/unknown']});
const model=(q,id)=>q.models.find(m=>m.modelId===id);
test('legacy is active and a retirement lower bound is not a retirement date',()=>{
 assert.equal(validateLifecycle(doc),true);
 const q=query(),p=model(q,opus).facts;
 assert.equal(p.status.value,'active-legacy');
 assert.equal(p.retirementNotBefore.value,'2027-09-22');
 assert.equal(p.migrationTarget.value,next);
 assert.equal(model(q,next).facts.status.value,'active');
 assert.equal(model(q,next).facts.migrationTarget.state,'unknown');
 assert.equal(q.entitlementChecked,false);assert.equal(q.retirementInferred,false);
 const later=query(doc,'2027-10-01');
 assert.equal(model(later,opus).facts.status.value,'active-legacy');
 assert.equal(model(later,opus).facts.status.state,'review-overdue');
});
test('historical queries do not leak later observations; unknowns stay explicit',()=>{
 const q=query(doc,'2026-12-26');
 assert.ok(q.models.every(m=>Object.values(m.facts).every(f=>f.state==='unknown')));
 assert.equal(model(query(),'anthropic/unknown').facts.status.value,null);
});
test('same-day disagreement is surfaced; older evidence remains in history',()=>{
 const c=doc.claims.find(c=>c.modelId===opus&&c.predicate==='status');
 const d=structuredClone(doc);d.claims.push({...c,value:'deprecated',locator:'Conflicting observation'});
 assert.equal(model(query(d),opus).facts.status.state,'conflict');
 assert.equal(model(query(d),opus).facts.status.value,null);
 d.claims.push({...c,value:'active',reviewedOn:'2026-12-28'});
 const p=model(query(d,'2026-12-28'),opus);
 assert.equal(p.facts.status.value,'active');
 assert.equal(p.history.filter(c=>c.predicate==='status').length,3);
});
test('invalid sources, dates, self-migrations and duplicates fail closed',()=>{
 for(const patch of [{source:'https://example.org/model'},{reviewedOn:'2026-02-30'},{predicate:'migrationTarget',value:opus},{predicate:'status',value:'unknown'}]){
  const d=structuredClone(doc);Object.assign(d.claims[0],patch);assert.throws(()=>validateLifecycle(d));
 }
 const d=structuredClone(doc);d.claims.push(d.claims[0]);assert.throws(()=>validateLifecycle(d),/Duplicate/);
 assert.throws(()=>query(doc,'2026-02-30'));
});
test('projection does not depend on claim order',()=>{
 assert.deepEqual(query({...doc,claims:[...doc.claims].reverse()}),query());
});
