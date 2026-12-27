import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {EvidenceArchive} from '../knowledge/archive.mjs';
import {DeltaJournal} from '../knowledge/delta.mjs';
const date=h=>'2026-12-23T'+String(h).padStart(2,'0')+':00:00.000Z';
const bytes=x=>Buffer.from(JSON.stringify(x));
const catalog=(id='example/model')=>bytes({models:{[id]:{id}},providers:{}});
const input=(id,h,extra={})=>({id,source:'models-dev',scope:'catalog',mode:'fixture',startedAt:date(h),finishedAt:date(h),payload:catalog(),...extra});
const npm=(version='1.0.0',extra={})=>bytes({name:'@openai/codex','dist-tags':{latest:version},versions:{[version]:{}},time:{[version]:date(0)},...extra});
function fixture(fn){
 const dir=mkdtempSync(join(tmpdir(),'modelaka-evidence-'));const path=join(dir,'archive.db');let db=new EvidenceArchive(path);
 try{fn(db,dir,path);}finally{db.close();rmSync(dir,{recursive:true,force:true});}
}
test('content deduplication, independent receipts, retry idempotence and conflict',()=>fixture(db=>{
 const a=db.append(input('a',1)),b=db.append(input('b',2));
 assert.equal(a.evidenceId,b.evidenceId);assert.deepEqual(db.counts(),{attempts:2,evidence:1,blobs:1});
 assert.equal(db.append(input('a',1)).replayed,true);
 assert.throws(()=>db.append(input('a',3)),/conflict/);
 assert.deepEqual(db.verify(),{attempts:2,evidence:1,blobs:1});
}));
test('changed data preserves exact historical bytes and failures do not replace success',()=>fixture(db=>{
 const a=db.append(input('a',1)),b=db.append(input('b',2,{payload:catalog('example/new')}));
 assert.notEqual(a.evidenceId,b.evidenceId);
 assert.deepEqual(db.evidence(a.evidenceId).payload,catalog());
 db.append(input('c',3,{payload:undefined,error:'timeout'}));
 const s=db.status('models-dev','catalog',date(10),'fixture');
 assert.equal(s.lastSuccess.id,'b');assert.equal(s.lastAttempt.id,'c');assert.equal(s.freshness,'stale');assert.equal(s.condition,'error');
 assert.equal(db.status('models-dev','catalog',date(1),'fixture').lastSuccess.id,'a');
 assert.equal(db.status('models-dev','catalog',date(10)).freshness,'unknown');
}));
test('npm retains only release facts and raw digest, not raw payload or selectors',()=>fixture(db=>{
 const get=(id,h,payload)=>input(id,h,{source:'npm-agent-releases',scope:'codex-cli',payload});
 const a=db.append(get('a',1,npm('1.0.0',{description:'not retained'}))),b=db.append(get('b',2,npm('1.0.0',{description:'changed prose'})));
 assert.equal(a.evidenceId,b.evidenceId);assert.notEqual(db.history('npm-agent-releases','codex-cli','fixture')[0].raw_digest,db.history('npm-agent-releases','codex-cli','fixture')[1].raw_digest);
 assert.deepEqual(JSON.parse(db.evidence(a.evidenceId).payload),{package:'@openai/codex',latestVersion:'1.0.0',latestReleaseDate:date(0),prereleases:[]});
 assert.notEqual(db.append(get('c',3,npm('1.1.0'))).evidenceId,a.evidenceId);
}));
test('invalid input, restricted sources and unsupported scope fail without partial writes',()=>fixture(db=>{
 assert.throws(()=>db.append(input('a',1,{payload:bytes({})})),/catalog/);
 assert.throws(()=>db.append(input('b',1,{source:'artificial-analysis'})),/not enabled/);
 assert.throws(()=>db.append(input('c',1,{scope:'unknown'})),/not enabled/);
 assert.throws(()=>db.append(input('d',1,{error:'raw failure'})),/failure receipt/);
 assert.deepEqual(db.counts(),{attempts:0,evidence:0,blobs:0});
}));
test('consistent backup restores archive and detects evidence corruption',()=>fixture((db,dir)=>{
 const a=db.append(input('a',1)),target=join(dir,'backup.db');db.backup(target);
 assert.throws(()=>db.backup(target),/exists/);
 const restored=new EvidenceArchive(target);
 try{assert.deepEqual(restored.verify(),db.counts());assert.deepEqual(restored.evidence(a.evidenceId).payload,catalog());restored.db.prepare('UPDATE blobs SET payload=?').run(bytes({bad:true}));assert.throws(()=>restored.verify(),/integrity failure/);}finally{restored.close();}
 assert.deepEqual(db.verify(),{attempts:1,evidence:1,blobs:1});
}));

test('native archive and K04 journal integrate and restore together',()=>fixture((db,dir)=>{
 db.append(input('a',1));db.append(input('b',2));db.append(input('c',3,{payload:undefined,error:'timeout'}));db.append(input('d',4,{payload:catalog('example/new')}));
 const journal=new DeltaJournal(db),r=journal.process('models-dev','catalog','fixture');
 assert.deepEqual(r.events.map(e=>e.kind),['baseline','unchanged','failure','changed']);
 assert.equal(r.events[3].changes.length,2);
 const path=join(dir,'journal-backup.db');db.backup(path);const restored=new EvidenceArchive(path);
 try{const j=new DeltaJournal(restored);assert.deepEqual(j.checkpoint('models-dev','catalog','fixture'),{last_id:'d',baseline_id:'d'});assert.deepEqual(j.event('d'),r.events[3]);assert.equal(j.process('models-dev','catalog','fixture').events.length,0);}finally{restored.close();}
}));
