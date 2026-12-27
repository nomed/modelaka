import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import {EvidenceArchive} from '../knowledge/archive.mjs';
import {collectOne,collectPilot} from '../knowledge/collect.mjs';
const time=h=>'2026-12-23T'+String(h).padStart(2,'0')+':00:00.000Z';
const catalog=id=>JSON.stringify({models:{[id]:{id}},providers:{}});
const response=(body,etag='"one"')=>new Response(body,{status:200,headers:{'content-type':'application/json',etag}});
async function fixture(fn){
 const dir=mkdtempSync(join(tmpdir(),'modelaka-live-')),archive=new EvidenceArchive(join(dir,'archive.db'));
 try{await fn(archive,dir);}finally{archive.close();rmSync(dir,{recursive:true,force:true});}
}
const run=(a,id,h,fetchImpl,extra={})=>collectOne(a,'models-dev','catalog',{id,now:()=>time(h),fetchImpl,...extra});
test('200 and conditional 304 retain one evidence and record fresh live lineage',()=>fixture(async a=>{
 const x=await run(a,'a',1,async(url,o)=>{assert.equal(url,'https://models.dev/catalog.json');assert.equal(o.redirect,'error');assert.equal(o.headers['if-none-match'],undefined);return response(catalog('lab/model'));});
 const y=await run(a,'b',2,async(_,o)=>{assert.equal(o.headers['if-none-match'],'"one"');return new Response(null,{status:304});});
 assert.equal(x.evidenceId,y.evidenceId);assert.deepEqual(a.verify(),{attempts:2,evidence:1,blobs:1});
 const st=a.status('models-dev','catalog',time(2),'live');assert.equal(st.lastSuccess.previous_id,'a');assert.equal(st.lastSuccess.http_status,304);assert.equal(st.freshness,'fresh');
 assert.equal(a.status('models-dev','catalog',time(2)).freshness,'unknown');
}));
test('changed payload, failures, wrong content type and oversized response',()=>fixture(async a=>{
 const x=await run(a,'a',1,async()=>response(catalog('lab/model')));
 const y=await run(a,'b',2,async()=>response(catalog('lab/new'),'"two"'));assert.notEqual(x.evidenceId,y.evidenceId);
 await run(a,'c',3,async()=>new Response(null,{status:503}));
 await run(a,'d',4,async()=>new Response('<html>',{headers:{'content-type':'text/html'}}));
 await run(a,'e',5,async()=>response(catalog('lab/new')),{limit:8});
 await run(a,'f',6,async()=>{throw new DOMException('timeout','TimeoutError');});
 await run(a,'g',7,async()=>{throw Error('private details not retained');});
 const h=a.history('models-dev','catalog','live');assert.deepEqual(h.slice(2).map(x=>x.error),['http','invalid-payload','invalid-payload','timeout','network']);
 const st=a.status('models-dev','catalog',time(10),'live');assert.equal(st.lastSuccess.id,'b');assert.equal(st.freshness,'stale');assert.equal(st.condition,'error');
 assert.deepEqual(a.verify(),{attempts:7,evidence:2,blobs:2});
}));
test('unexpected 304 and invalid source fail closed',()=>fixture(async a=>{
 await run(a,'a',1,async()=>new Response(null,{status:304}));
 assert.equal(a.history('models-dev','catalog','live')[0].error,'invalid-payload');
 await assert.rejects(collectOne(a,'artificial-analysis','anything',{fetchImpl:()=>{throw Error('must not fetch');}}),/not enabled/);
 assert.equal(a.counts().evidence,0);
}));
test('two-source pilot stores npm facts only and continues after first source failure',()=>fixture(async a=>{
 const result=await collectPilot(a,{now:()=>time(2),fetchImpl:async url=>{
  if(url.includes('models.dev'))return new Response(null,{status:503});
  assert.equal(url,'https://registry.npmjs.org/%40openai%2Fcodex');
  return response(JSON.stringify({name:'@openai/codex','dist-tags':{latest:'1.0.0'},versions:{'1.0.0':{}},time:{'1.0.0':time(0)},description:'not retained'}));
 }});
 assert.deepEqual(result.map(x=>x.status.condition),['error','ok']);
 const ev=JSON.parse(a.evidence(result[1].receipt.evidenceId).payload);assert.equal(ev.latestVersion,'1.0.0');assert.ok(!('description' in ev));
 assert.deepEqual(a.verify(),{attempts:2,evidence:1,blobs:1});
}));
test('v1 schema migration preserves pre-existing offline records',()=>fixture(async(a,dir)=>{
 // Construct legacy schema with one failure receipt; migration must preserve its exact fields.
 const path=join(dir,'legacy.db'),db=new DatabaseSync(path);
 db.exec("CREATE TABLE blobs(digest TEXT PRIMARY KEY,payload BLOB NOT NULL,bytes INTEGER NOT NULL); CREATE TABLE evidence(id TEXT PRIMARY KEY,source TEXT NOT NULL,scope TEXT NOT NULL,uri TEXT NOT NULL,parser TEXT NOT NULL,rights TEXT NOT NULL,digest TEXT NOT NULL REFERENCES blobs(digest)); CREATE TABLE attempts(id TEXT PRIMARY KEY,source TEXT NOT NULL,scope TEXT NOT NULL,mode TEXT NOT NULL CHECK(mode IN ('fixture','offline-import')),started_at TEXT NOT NULL,finished_at TEXT NOT NULL,outcome TEXT NOT NULL,error TEXT,raw_digest TEXT,evidence_id TEXT REFERENCES evidence(id),fingerprint TEXT NOT NULL); CREATE INDEX attempts_scope ON attempts(source,scope,mode,finished_at,id); PRAGMA user_version=1;");
 db.prepare('INSERT INTO attempts VALUES (?,?,?,?,?,?,?,?,?,?,?)').run('legacy','models-dev','catalog','fixture',time(0),time(0),'error','timeout',null,null,'legacy-fingerprint');db.close();
 const migrated=new EvidenceArchive(path);
 try{assert.equal(migrated.history('models-dev','catalog','fixture')[0].id,'legacy');assert.equal(migrated.db.prepare('PRAGMA user_version').get().user_version,2);await run(migrated,'live',1,async()=>response(catalog('lab/model')));assert.deepEqual(migrated.verify(),{attempts:2,evidence:1,blobs:1});}finally{migrated.close();}
}));

test('weak and strong equivalent ETags revalidate with original lineage',()=>fixture(async a=>{
 const x=await run(a,'a',1,async()=>response(catalog('lab/model'),'W/"one"'));
 const y=await run(a,'b',2,async(_,o)=>{
  assert.equal(o.headers['if-none-match'],'W/"one"');
  return new Response(null,{status:304,headers:{etag:'"one"'}});
 });
 assert.equal(y.evidenceId,x.evidenceId);
 const h=a.history('models-dev','catalog','live');
 assert.equal(h[1].previous_id,'a');assert.equal(h[1].etag,'W/"one"');assert.equal(h[1].http_status,304);
 assert.deepEqual(a.verify(),{attempts:2,evidence:1,blobs:1});
}));
test('mismatched 304 recovers only through fresh validated 200 with shared timeout',()=>fixture(async a=>{
 const x=await run(a,'a',1,async()=>response(catalog('lab/model')));
 let calls=0,signal;
 const y=await run(a,'b',2,async(_,o)=>{
  if(++calls===1){signal=o.signal;assert.equal(o.headers['if-none-match'],'"one"');return new Response(null,{status:304,headers:{etag:'"other"'}});}
  assert.equal(o.signal,signal);assert.equal(o.headers['if-none-match'],undefined);assert.equal(o.headers['cache-control'],'no-cache');assert.equal(o.redirect,'error');
  return response(catalog('lab/new'),'"other"');
 });
 assert.equal(calls,2);assert.notEqual(x.evidenceId,y.evidenceId);
 const h=a.history('models-dev','catalog','live');assert.equal(h[1].http_status,200);assert.equal(h[1].previous_id,null);
 assert.deepEqual(a.verify(),{attempts:2,evidence:2,blobs:2});
}));
test('repeated or invalid conditional response never refreshes prior evidence',()=>fixture(async a=>{
 await run(a,'a',1,async()=>response(catalog('lab/model')));
 let calls=0;
 await run(a,'b',2,async()=>{calls++;return new Response(null,{status:304,headers:{etag:'"different"'}});});
 assert.equal(calls,2);
 const st=a.status('models-dev','catalog',time(2),'live');
 assert.equal(st.lastAttempt.error,'invalid-payload');assert.equal(st.lastSuccess.id,'a');
 assert.deepEqual(a.verify(),{attempts:2,evidence:1,blobs:1});
}));
