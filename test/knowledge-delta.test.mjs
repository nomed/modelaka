import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {DeltaJournal,compareEvidence} from '../knowledge/delta.mjs';
const model=(id,extra={})=>({id,...extra});
const catalog=(models,providers={})=>({models,providers});
const first=catalog({'lab/a':model('lab/a',{context:10}),'lab/b':model('lab/b')},{p:{models:{x:{status:'active',cost:2}}}});
const next=catalog({'lab/a':model('lab/a',{context:20}),'lab/c':model('lab/c')},{p:{models:{x:{status:'active',cost:3}}}});
const time=h=>'2026-12-23T'+String(h).padStart(2,'0')+':00:00.000Z';
// Storage-boundary fixture: same receipt columns used by K03; no network or production data.
function fixture(fn){
 const dir=mkdtempSync(join(tmpdir(),'modelaka-delta-')),path=join(dir,'archive.db');let db=new DatabaseSync(path);
 db.exec('PRAGMA foreign_keys=ON; CREATE TABLE attempts(id TEXT PRIMARY KEY, source TEXT, scope TEXT, mode TEXT, started_at TEXT, finished_at TEXT, outcome TEXT, error TEXT, evidence_id TEXT, http_status INTEGER); CREATE TABLE payloads(id TEXT PRIMARY KEY, body TEXT);');
 const archive={get db(){return db;},evidence(id){const r=db.prepare('SELECT body FROM payloads WHERE id=?').get(id);return r?{payload:Buffer.from(r.body)}:null;}};
 const add=(id,h,evidenceId,data,extra={})=>{if(data)db.prepare('INSERT OR IGNORE INTO payloads VALUES(?,?)').run(evidenceId,JSON.stringify(data));const r={source:'models-dev',scope:'catalog',mode:'fixture',started_at:time(h),finished_at:time(h),outcome:evidenceId?'success':'error',error:evidenceId?null:'timeout',http_status:200,...extra};db.prepare('INSERT INTO attempts VALUES(?,?,?,?,?,?,?,?,?,?)').run(id,r.source,r.scope,r.mode,r.started_at,r.finished_at,r.outcome,r.error,evidenceId,r.http_status);};
 try{fn({archive,add,reopen(){db.close();db=new DatabaseSync(path);db.exec('PRAGMA foreign_keys=ON');}});}finally{db.close();rmSync(dir,{recursive:true,force:true});}
}
const process=j=>j.process('models-dev','catalog','fixture');
test('canonical models and provider offerings remain separate; absence is a review candidate',()=>{
 const d=compareEvidence('models-dev',first,next);assert.equal(d.changes.length,4);
 assert.deepEqual(d.changes.map(x=>[x.kind,x.id,x.change,x.fields??null]),[['canonical-model','lab/a','changed',['context']],['canonical-model','lab/b','missing-candidate',null],['canonical-model','lab/c','added',null],['offering',['p','x'],'changed',['cost']]]);
 assert.ok(compareEvidence('models-dev',first,JSON.parse(JSON.stringify(first))).semanticEqual);
 assert.deepEqual(compareEvidence('npm-agent-releases',{package:'p',latestVersion:'1'},{package:'p',latestVersion:'2'}).changes[0].fields,['latestVersion']);
});
test('baseline, deduplication, failure, change and checkpoint survive restart',()=>fixture(({archive,add,reopen})=>{
 add('a',1,'e1',first);add('b',2,'e1');add('c',3,null);add('d',4,'e2',next);
 let j=new DeltaJournal(archive);assert.deepEqual(j.process('models-dev','catalog','fixture',2).events.map(e=>e.kind),['baseline','unchanged']);reopen();j=new DeltaJournal(archive);
 const r=process(j);assert.deepEqual(r.events.map(e=>e.kind),['failure','changed']);assert.equal(r.events[1].previousEvidenceId,'e1');assert.equal(r.events[1].changes.length,4);assert.deepEqual(r.checkpoint,{last_id:'d',baseline_id:'d'});assert.equal(process(j).events.length,0);assert.equal(j.event('c').error,'timeout');
}));
test('late and overlapping acquisitions never roll back the accepted baseline',()=>fixture(({archive,add})=>{
 add('a',2,'e1',first);const j=new DeltaJournal(archive);process(j);add('late',1,'e2',next);add('overlap',3,'e2',null,{started_at:time(1)});add('conditional',4,'e2',null,{http_status:304});
 const r=process(j);assert.deepEqual(r.events.map(e=>e.kind),['late-review','overlap-review','overlap-review']);assert.equal(r.checkpoint.baseline_id,'a');add('fresh',5,'e2');assert.equal(process(j).events[0].kind,'changed');
}));
test('JSON key reorder is representation-only; other envelope changes remain visible',()=>fixture(({archive,add})=>{
 add('a',1,'e1',first);add('b',2,'e2',{providers:first.providers,models:first.models});add('c',3,'e3',{...first,version:2});const j=new DeltaJournal(archive);assert.deepEqual(process(j).events.map(e=>e.kind),['baseline','representation-only','envelope-changed']);
}));
test('transaction rolls back on missing evidence; separate streams and modes',()=>fixture(({archive,add})=>{
 add('a',1,'e1',first);add('b',2,'missing');add('live',1,'e1',null,{mode:'live'});const j=new DeltaJournal(archive);assert.throws(()=>process(j),/Missing evidence/);assert.equal(j.checkpoint('models-dev','catalog','fixture'),null);assert.equal(j.event('a'),null);assert.equal(j.process('models-dev','catalog','live').events[0].kind,'baseline');assert.throws(()=>j.process('bad','catalog'),/Invalid delta stream/);
}));
