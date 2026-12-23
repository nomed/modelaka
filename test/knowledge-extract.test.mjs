import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {extractEvent,ExtractionJournal} from '../knowledge/extract.mjs';
const catalog=(x)=>({models:{'lab/m':{id:'lab/m',...x}},providers:{p:{models:{x:{cost:1}}}}});
const event=(extra={})=>({source:'models-dev',scope:'catalog',mode:'fixture',receiptId:'a',evidenceId:'e1',previousEvidenceId:null,finishedAt:'2026-12-23T00:00:00.000Z',kind:'baseline',changes:[],...extra});
test('baseline preserves typed facts with pointers; ignores price, prose and benchmarks',()=>{
 const data=catalog({name:'Model',open_weights:false,limit:{context:100},capabilities:{tools:{supported:true}},modalities:{input:['text']},cost:{input:1},description:'Untrusted text',benchmarks:[{score:99}]});
 const r=extractEvent(event(),null,data);
 assert.deepEqual(r.claims.map(x=>x.predicate),['name','open_weights','modalities.input','limit.context','capabilities.tools.supported']);
 assert.equal(r.claims[1].value,false);assert.equal(r.claims[3].path,'/models/lab~1m/limit/context');
 assert.equal(r.claims[3].unit,'tokens');assert.ok(r.claims.every(x=>x.reviewState==='proposed'&&x.method==='source-reported'&&x.evidenceId==='e1'));
});
test('only changed supported fields produce proposals; missing/invalid fields are review only',()=>{
 const before=catalog({name:'M',open_weights:false,limit:{context:100},reasoning:true}),after=catalog({name:'M',open_weights:false,limit:{context:200},reasoning:'unknown'});
 const r=extractEvent(event({kind:'changed',previousEvidenceId:'e0',changes:[{kind:'canonical-model',id:'lab/m',change:'changed'}]}),before,after);
 assert.deepEqual(r.claims.map(x=>[x.predicate,x.value]),[['limit.context',200]]);
 assert.deepEqual(r.review.map(x=>[x.predicate,x.reason]),[['reasoning','field-missing-or-invalid']]);
});
test('absence, error and late evidence never assert negative facts',()=>{
 const before=catalog({name:'M'});
 const r=extractEvent(event({kind:'changed',previousEvidenceId:'e0',changes:[{kind:'canonical-model',id:'lab/m',change:'missing-candidate'}]}),before,{models:{},providers:{}});
 assert.equal(r.claims.length,0);assert.equal(r.review[0].reason,'subject-missing-candidate');
 for(const kind of ['failure','unchanged','late-review','overlap-review','representation-only','envelope-changed'])assert.equal(extractEvent(event({kind}),null,null).claims.length,0);
});
test('npm extracts package metadata, never model identity or entitlement',()=>{
 const r=extractEvent(event({source:'npm-agent-releases',scope:'codex-cli'}),null,{package:'@openai/codex',latestVersion:'1.0.0',latestReleaseDate:'2026-12-23T00:00:00.000Z',prereleases:[]});
 assert.equal(r.claims.length,4);assert.ok(r.claims.every(x=>x.subject.kind==='agent-release'));
});
test('durable processing resumes without duplicate proposals; batch rolls back on missing evidence',()=>{
 const dir=mkdtempSync(join(tmpdir(),'modelaka-extract-')),path=join(dir,'archive.db');let db=new DatabaseSync(path);
 db.exec('PRAGMA foreign_keys=ON; CREATE TABLE attempts(id TEXT PRIMARY KEY,source TEXT,scope TEXT,mode TEXT,finished_at TEXT); CREATE TABLE delta_events(receipt_id TEXT PRIMARY KEY REFERENCES attempts(id),body TEXT);');
 const a=event(),b=event({receiptId:'b',kind:'changed',previousEvidenceId:'e1',evidenceId:'e2',changes:[{kind:'canonical-model',id:'lab/m',change:'changed'}]});
 for(const e of [a,b]){db.prepare('INSERT INTO attempts VALUES(?,?,?,?,?)').run(e.receiptId,e.source,e.scope,e.mode,e.finishedAt);db.prepare('INSERT INTO delta_events VALUES(?,?)').run(e.receiptId,JSON.stringify(e));}
 const data=new Map([['e1',catalog({name:'M'})]]);
 const archive={get db(){return db;},evidence(id){return data.has(id)?{source:'models-dev',scope:'catalog',payload:Buffer.from(JSON.stringify(data.get(id)))}:null;}};
 const delta={validate(){},event(id){return JSON.parse(db.prepare('SELECT body FROM delta_events WHERE receipt_id=?').get(id).body);}};
 try{
  let j=new ExtractionJournal(archive,delta);
  assert.throws(()=>j.process('models-dev','catalog','fixture'),/Missing/);assert.equal(j.event('a'),null);
  data.set('e2',catalog({name:'New'}));assert.equal(j.process('models-dev','catalog','fixture',1).events.length,1);
  db.close();db=new DatabaseSync(path);db.exec('PRAGMA foreign_keys=ON');j=new ExtractionJournal(archive,delta);
  assert.equal(j.process('models-dev','catalog','fixture').events.length,1);assert.equal(j.event('b').claims[0].value,'New');
  assert.equal(j.process('models-dev','catalog','fixture').events.length,0);
 }finally{db.close();rmSync(dir,{recursive:true,force:true});}
});
