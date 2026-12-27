import test from 'node:test';
import assert from 'node:assert/strict';
import {identityReview,reviewPacket} from '../knowledge/identity.mjs';
const row=(nativeModelId,v,kind='unknown')=>({nativeModelId,kind,harnessVersions:v?[v]:[],verified:null,canonicalModelId:null,sources:[]});
const catalog={schemaVersion:1,agents:{cli:{release:{latestVersion:'2.0.0'},entries:[row('m','1.0.0'),row('M','2.0.0'),row('m[high]','2.0.0'),row('auto','2.0.0','alias')]},other:{release:{latestVersion:'3.0.0'},entries:[]}},modelGuidance:{'lab/m':{},'lab/auto':{}}};
const packet={harness:'cli',selector:'m',version:'1.0.0',canonicalId:'lab/m',method:'provider-documentation',explicitCorrespondence:true,evidence:{sha256:'a'.repeat(64),locator:'section 1',source:'https://example.org/doc',scopeStatement:'version-specific correspondence'}};
const ids=new Set(['lab/m']);
test('literal review leads are not identity bindings; no case folding or suffix stripping',()=>{
 const r=identityReview(catalog),leads=r.queue.filter(x=>x.kind==='identity-review');
 assert.equal(leads.length,1);assert.equal(leads[0].selector,'m');assert.equal(leads[0].scope,'historical');assert.equal(leads[0].eligible,false);assert.equal(r.exactEntries,0);
});
test('recorded current inventory gaps are distinct from historical entries',()=>{
 const r=identityReview(catalog);assert.equal(r.agents[0].latestScoped,3);assert.equal(r.agents[1].state,'inventory-missing');assert.equal(r.queue.find(x=>x.kind==='inventory-review').version,'3.0.0');
});
test('documentation packet only passes structural human-review readiness',()=>{
 const r=reviewPacket(packet,ids,catalog);assert.equal(r.state,'ready-for-human-review');assert.equal(r.promotionAllowed,false);assert.equal(r.identityVerified,false);
});
test('wrong version, alias and missing canonical identity fail closed',()=>{
 assert.ok(reviewPacket({...packet,version:'2.0.0'},ids,catalog).blockers.includes('scoped-row-missing'));
 assert.ok(reviewPacket({...packet,selector:'auto',version:'2.0.0'},ids,catalog).blockers.includes('moving-alias'));
 assert.ok(reviewPacket(packet,new Set(),catalog).blockers.includes('canonical-id-not-established'));
});
test('probe requires contemporaneous prior approval and native isolation evidence',()=>{
 const p={...packet,method:'acp-probe-native-record',approvedAt:'2026-12-23T01:00:00Z',executedAt:'2026-12-23T02:00:00Z',priorApprovalReference:'public-reference',isolationAttested:true,noFallbackAttested:true,nativeRecordAttested:true,canonicalCorrespondenceAttested:true};
 assert.equal(reviewPacket(p,ids,catalog).state,'ready-for-human-review');
 assert.ok(reviewPacket({...p,approvedAt:'2026-12-23T03:00:00Z'},ids,catalog).blockers.includes('prior-approval-required'));
 assert.ok(reviewPacket({...p,nativeRecordAttested:false},ids,catalog).blockers.includes('native-record-and-isolation-required'));
});
