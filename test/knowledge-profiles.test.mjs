import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {extractEvent} from '../knowledge/extract.mjs';
import {projectProfiles,readProfiles} from '../knowledge/profiles.mjs';
const date=h=>'2026-12-23T'+String(h).padStart(2,'0')+':00:00.000Z';
const catalog=(x)=>({models:{'lab/m':{id:'lab/m',...x},'lab/sparse':{id:'lab/sparse'}},providers:{}});
const ev=(id,h,kind='baseline',extra={})=>({source:'models-dev',scope:'catalog',mode:'fixture',receiptId:id,evidenceId:'e'+id,previousEvidenceId:null,finishedAt:date(h),kind,changes:[],...extra});
const change=(id,h,prev='a',type='changed')=>ev(id,h,'changed',{previousEvidenceId:'e'+prev,changes:[{kind:'canonical-model',id:'lab/m',change:type}]});
const build=(events,ids=['lab/m','lab/sparse'])=>projectProfiles(events,ids,'fixture');
const model=r=>r.profiles.find(p=>p.canonicalModelId==='lab/m');
test('profiles include sparse models; explicit false differs from unknown; provenance preserved',()=>{
 const first=catalog({name:'M',tool_call:false,limit:{context:100}});
 const p=build([extractEvent(ev('a',1),null,first)]);
 assert.equal(p.profiles.length,2);assert.equal(p.profiles[1].fields.length,0);
 assert.equal(model(p).capabilities.tools.value,false);assert.equal(model(p).capabilities.reasoning.state,'unknown');
 assert.equal(model(p).fields.find(f=>f.predicate==='limit.context').evidenceId,'ea');
});
test('incremental updates retain original provenance and surface missing fields',()=>{
 const a=catalog({name:'M',reasoning:true,limit:{context:100}}),b=catalog({name:'M',limit:{context:200}});
 const p=model(build([extractEvent(ev('a',1),null,a),extractEvent(change('b',2),a,b)]));
 assert.equal(p.fields.find(f=>f.predicate==='name').receiptId,'a');
 assert.equal(p.fields.find(f=>f.predicate==='limit.context').value,200);
 assert.equal(p.fields.find(f=>f.predicate==='reasoning').state,'review-required');
 assert.equal(p.capabilities.reasoning.value,null);
});
test('legacy and schema-two capability disagreement remains a conflict',()=>{
 const a=catalog({tool_call:false,capabilities:{tools:{supported:true}}});
 const p=model(build([extractEvent(ev('a',1),null,a)]));
 assert.equal(p.capabilities.tools.state,'conflict');assert.equal(p.capabilities.tools.value,null);assert.equal(p.capabilities.tools.evidence.length,2);
});
test('absent model is not deleted; reappearance restores supported claims; failed and ambiguous events cannot advance baseline',()=>{
 const a=catalog({name:'M',reasoning:true}),b={models:{'lab/sparse':{id:'lab/sparse'}},providers:{}};
 const e=[extractEvent(ev('a',1),null,a),extractEvent(change('b',2,'a','missing-candidate'),a,b),extractEvent(ev('c',3,'failure'),null,null),extractEvent(ev('d',4,'late-review'),null,null)];
 const p=build(e,['lab/sparse']);assert.equal(p.baseline.receiptId,'b');assert.equal(model(p).presence,'missing-candidate');assert.equal(model(p).capabilities.reasoning.state,'unknown');
 e.push(extractEvent(change('e',5,'b','added'),b,a));assert.equal(model(build(e)).capabilities.reasoning.value,true);
});
test('mixed modes and duplicate receipts are rejected; empty history stays unknown',()=>{
 const a=extractEvent(ev('a',1),null,catalog({name:'M'}));
 assert.throws(()=>build([a,a]),/Incompatible/);assert.throws(()=>projectProfiles([a],[],'live'),/Incompatible/);
 assert.equal(projectProfiles([],[],'live').baseline,null);
});
test('SQLite read projection reports backlog, cutoff and replay cap without mutating journal',()=>{
 const db=new DatabaseSync(':memory:');
 db.exec('CREATE TABLE attempts(id TEXT PRIMARY KEY,source TEXT,scope TEXT,mode TEXT,finished_at TEXT); CREATE TABLE delta_events(receipt_id TEXT PRIMARY KEY); CREATE TABLE extraction_events(receipt_id TEXT PRIMARY KEY);');
 const a=catalog({name:'M'}),event=extractEvent(ev('a',1),null,a);
 for(const [id,h] of [['a',1],['b',2],['c',3]])db.prepare('INSERT INTO attempts VALUES(?,?,?,?,?)').run(id,'models-dev','catalog','fixture',date(h));
 db.exec("INSERT INTO delta_events VALUES('a'),('b'); INSERT INTO extraction_events VALUES('a');");
 const archive={db,evidence(id){return id==='ea'?{source:'models-dev',scope:'catalog',payload:Buffer.from(JSON.stringify(a))}:null;},status(){return {freshness:'unknown'};}};
 const extraction={event(id){return id==='a'?event:null;}};
 try{const p=readProfiles(archive,extraction,{mode:'fixture',asOf:date(3)});assert.deepEqual(p.processing,{attempts:3,pendingDelta:1,pendingExtraction:1,ambiguous:0,processed:1});
 assert.equal(readProfiles(archive,extraction,{mode:'fixture',asOf:date(0)}).profiles.length,0);
 assert.throws(()=>readProfiles(archive,extraction,{mode:'fixture',maxEvents:0}),/Invalid/);
 assert.equal(db.prepare('SELECT count(*) AS n FROM extraction_events').get().n,1);
 }finally{db.close();}
});
