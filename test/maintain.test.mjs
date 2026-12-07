import test from 'node:test';
import assert from 'node:assert/strict';
import {buildReport} from '../scripts/maintain.mjs';
const today='2026-12-07', source='https://example.com/evidence';
const observed={date:'2026-12-01',method:'acp-catalog',source};
const row=(nativeModelId,kind,canonicalModelId=null)=>({nativeModelId,kind,canonicalModelId,status:'active',harnessVersions:['1.0.0'],observed,verified:kind==='exact'?{date:'2026-12-01',method:'provider-documentation'}:null,summary:'Synthetic fixture.',useWhen:'Test only.',sources:[source]});
const docs=[['fixture.json',{harness:'fixture',entries:[row('model','exact','example/model'),row('auto','alias'),row('candidate','unknown')]}]];
const snapshot=(models)=>({models:Object.fromEntries(Object.keys(models).map(id=>['example/'+id,{id:'example/'+id}])),providers:{example:{models}}});
const before=snapshot({model:{status:'active'},old:{}}),current=snapshot({model:{status:'deprecated'},fresh:{}});
const observation=(nativeModelIds,extra={})=>({harness:'fixture',harnessVersion:'1.0.0',date:today,method:'acp-catalog',source,completeness:'complete',nativeModelIds,...extra});
const report=(observations,notices=[],prev=before,next=current)=>buildReport(docs,{observations,notices},prev,next,{today});
test('new IDs and versions remain unknown; alias is not automatically canonicalized',()=>{
  const r=report([observation(['new','model','auto'],{harnessVersion:'1.0.1'})]);
  assert.equal(r.newEntries.length,3); assert.ok(r.newEntries.every(x=>x.entry.kind==='unknown'&&x.entry.canonicalModelId===null&&x.entry.verified===null&&x.entry.observed));
  assert.deepEqual(r.newEntries.find(x=>x.entry.nativeModelId==='auto').priorKinds,['alias']);
  assert.equal(r.newEntries.find(x=>x.entry.nativeModelId==='model').reason,'new-version');
  assert.equal(r.missingCandidates.length,0);
});
test('complete absence is review-only; partial, failed and stale input never imply removal',()=>{
  const complete=report([observation(['model'])]);
  assert.deepEqual(complete.missingCandidates.map(x=>x.nativeModelId),['auto','candidate']);
  assert.ok(complete.missingCandidates.every(x=>!Object.hasOwn(x,'status')));
  for(const o of [observation(['model'],{completeness:'partial'}),observation([],{completeness:'failed'}),observation(['model'],{date:'2026-11-30'})]) assert.equal(report([o]).missingCandidates.length,0);
  assert.throws(()=>report([observation([])]),/invalid observation/);
});
test('new evidence refreshes observation but repeat scans do not create daily PRs',()=>{
  const r=report([observation(['model','auto','candidate'],{source:'https://example.com/new-evidence'})]);
  assert.equal(r.observationUpdates.length,3); assert.equal(r.unresolved.length,1);
  assert.ok(r.observationUpdates.every(x=>!Object.hasOwn(x,'verified')&&!Object.hasOwn(x,'canonicalModelId')));
  assert.equal(report([observation(['model','auto','candidate'],{date:'2026-12-01'})]).reviewRequired,false);
  assert.equal(report([observation(['model','auto','candidate'])]).reviewRequired,false);
});
test('upstream changes are metadata-only; missing exact join requires review',()=>{
  const r=report([]);
  assert.deepEqual(r.upstream.addedIds,['example/fresh']); assert.deepEqual(r.upstream.removedIds,['example/old']);
  assert.deepEqual(r.upstream.providerStatusChanges,[{provider:'example',nativeModelId:'model',before:'active',after:'deprecated'}]);
  assert.equal(r.reviewRequired,false);
  const missing=report([],[],before,snapshot({fresh:{}}));
  assert.equal(missing.missingExactMappings[0].canonicalModelId,'example/model'); assert.equal(missing.reviewRequired,true);
  assert.throws(()=>report([],[],before,{models:{},providers:{}}),/empty model catalog/);
});
test('vendor notices are deduplicated and require review, never apply lifecycle or identity',()=>{
  const n={harness:'fixture',harnessVersion:'1.0.0',nativeModelId:'model',date:today,type:'deprecation',source};
  const r=report([],[n,n]); assert.deepEqual(r.notices,[n]); assert.equal(r.reviewRequired,true);
  assert.equal(r.newEntries.length,0); assert.equal(r.observationUpdates.length,0);
});
test('privacy and malformed observations fail closed without echoing input',()=>{
  for(const o of [observation(['x'],{accountId:'private'}),observation(['someone@example.com']),observation(['x'],{source:'https://example.com/?token=x'}),observation(['x'],{date:'2026-02-30'}),observation(['x','x']),observation(['x'.repeat(257)]),observation(['x'],{source:'https://example.com/ghp_example_token'})]) assert.throws(()=>report([o]),/invalid/);
  assert.throws(()=>report([observation(['x']),observation(['y'])]),/duplicate observation scope/);
  assert.throws(()=>report([],[{type:'alias',rawLog:'private'}]),/invalid vendor notice/);
});
test('proposal fingerprint is independent of observation ID order and does not mutate baseline',()=>{
  const baseline=JSON.stringify(docs);
  const one=report([observation(['new-z','new-a','model'])]);
  const two=report([observation(['model','new-a','new-z'])]);
  assert.deepEqual(one,two); assert.equal(JSON.stringify(docs),baseline);
});

test('repeat absence and new-selector evidence refresh the same proposal fingerprint',()=>{
  const first=report([observation(['new','model'],{date:'2026-12-06'})]);
  const next=report([observation(['new','model'],{date:today,source:'https://example.com/new-evidence'})]);
  // Only the first missing/new selector proposal stays stable when its own evidence changes.
  assert.equal(first.reviewFingerprint,report([observation(['new','model'],{date:today})]).reviewFingerprint);
  assert.notEqual(first.reviewFingerprint,next.reviewFingerprint); // Existing model evidence is also newly actionable.
  assert.equal(report([observation(['new'],{date:'2026-12-06'})]).reviewFingerprint,report([observation(['new'],{date:today,source:'https://example.com/new-evidence'})]).reviewFingerprint);
});
test('missing guidance canonical IDs trigger review without relying on verified harness mappings',()=>{
  const r=buildReport(docs,{observations:[],notices:[]},before,current,{today,guidanceModelIds:['example/model','example/old']});
  assert.deepEqual(r.missingGuidanceModels,['example/old']);
  assert.equal(r.reviewRequired,true);
});
