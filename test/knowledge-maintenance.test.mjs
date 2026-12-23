import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
import {EvidenceArchive} from '../knowledge/archive.mjs';
import {collectOne} from '../knowledge/collect.mjs';
import {DeltaJournal} from '../knowledge/delta.mjs';
import {ExtractionJournal} from '../knowledge/extract.mjs';
import {MaintenanceJournal,maintainOnce} from '../knowledge/maintenance.mjs';
const revision='a'.repeat(40);
const model=n=>({models:{'lab/m':{id:'lab/m',name:'Fixture',limit:{context:n}}},providers:{}});
const npm={name:'@openai/codex','dist-tags':{latest:'1.0.0'},versions:{'1.0.0':{}},time:{'1.0.0':'2026-12-22T00:00:00.000Z'}};
const json=(data,etag)=>new Response(JSON.stringify(data),{status:200,headers:{'content-type':'application/json',etag}});
async function fixture(fn){
 const dir=mkdtempSync(join(tmpdir(),'modelaka-maintenance-')),path=join(dir,'archive.db');
 const archive=new EvidenceArchive(path),delta=new DeltaJournal(archive),extraction=new ExtractionJournal(archive,delta);
 let ticks=0,n=100,fail=false,conditional=false;
 const now=()=>new Date(Date.UTC(2026,11,23,0,0,ticks++)).toISOString();
 const fetchImpl=async(url,o)=>{
  if(url.includes('models.dev')){
   if(fail)return new Response(null,{status:503});
   if(conditional&&o.headers['if-none-match']===`"m${n}"`)return new Response(null,{status:304});
   return json(model(n),`"m${n}"`);
  }
  assert.equal(url,'https://registry.npmjs.org/%40openai%2Fcodex');
  if(conditional&&o.headers['if-none-match']==='"npm"')return new Response(null,{status:304});
  return json(npm,'"npm"');
 };
 const collect=(source,scope)=>collectOne(archive,source,scope,{fetchImpl,now});
 const run=(id,extra={})=>maintainOnce({archive,delta,extraction,collect,revision,id,now,...extra});
 try{await fn({archive,delta,extraction,collect,run,now,dir,setModel:v=>{n=v;},setFail:v=>{fail=v;},setConditional:v=>{conditional=v;}});}
 finally{archive.close();rmSync(dir,{recursive:true,force:true});}
}
const step=(r,stage,scope)=>r.receipt.steps.find(s=>s.stage===stage&&s.scope===scope);
const count=(archive,table)=>archive.db.prepare('SELECT count(*) AS n FROM '+table).get().n;
test('native archive + mocked HTTP + delta + extraction + maintenance: baseline, 304, degraded source, deduped review',()=>fixture(async({archive,run,setModel,setFail,setConditional})=>{
 const a=await run('a');assert.equal(a.receipt.state,'ok');assert.equal(step(a,'extract','models-dev').claims,2);assert.equal(step(a,'extract','npm-agent-releases').claims,4);
 assert.equal(count(archive,'maintenance_proposals'),0);
 setConditional(true);const b=await run('b');assert.equal(b.receipt.state,'ok');assert.equal(step(b,'collect','models-dev').httpStatus,304);assert.equal(step(b,'delta','models-dev').kinds.unchanged,1);assert.equal(archive.counts().evidence,2);
 setModel(200);const c=await run('c');assert.equal(c.receipt.state,'ok');assert.equal(step(c,'extract','models-dev').claims,1);assert.equal(step(c,'review','models-dev').created,1);
 setFail(true);const d=await run('d');assert.equal(d.receipt.state,'degraded');assert.equal(step(d,'collect','models-dev').error,'http');assert.equal(step(d,'collect','models-dev').lastSuccessAt,step(c,'collect','models-dev').lastSuccessAt);assert.equal(step(d,'delta','models-dev').kinds.failure,1);
 setFail(false);setModel(100);assert.equal((await run('e')).receipt.state,'ok');setModel(200);const f=await run('f');assert.equal(step(f,'review','models-dev').created,0);assert.equal(step(f,'review','models-dev').linked,1);assert.equal(count(archive,'maintenance_proposals'),2);assert.equal(count(archive,'maintenance_proposal_links'),12);assert.deepEqual(archive.verify(),{attempts:12,evidence:3,blobs:3});
}));
test('bounded batches report backlog and later cycle drains committed receipts',()=>fixture(async({archive,collect,run})=>{
 for(let i=0;i<3;i++)await collect('models-dev','catalog');
 const a=await run('a',{batchSize:1,maxBatches:1});assert.equal(a.receipt.state,'degraded');assert.equal(step(a,'delta','models-dev').pending,3);assert.equal(step(a,'delta','models-dev').processed,1);
 const b=await run('b');assert.equal(b.receipt.state,'ok');assert.equal(step(b,'delta','models-dev').pending,0);assert.equal(step(b,'extract','models-dev').pending,0);assert.equal(step(b,'review','models-dev').pending,0);assert.equal(count(archive,'maintenance_proposal_links'),7);
}));
test('interrupted run is retained; committed work resumes and backup reopens terminal receipt',()=>fixture(async({archive,run,collect,now,dir})=>{
 const journal=new MaintenanceJournal(archive);journal.start({id:'interrupted',revision,mode:'live',now:now()});await collect('models-dev','catalog');
 const a=await run('a');assert.equal(a.interruptedRuns,1);assert.equal(journal.receipt('interrupted').state,'interrupted');assert.equal(step(a,'delta','models-dev').processed,2);assert.equal(a.receipt.state,'ok');
 const path=join(dir,'backup.db');archive.backup(path);const copy=new EvidenceArchive(path);
 try{assert.deepEqual(copy.verify(),archive.counts());assert.deepEqual(new MaintenanceJournal(copy).receipt('a'),a.receipt);}finally{copy.close();}
 journal.backupResult('a',now(),{verified:true,counts:archive.counts()});assert.equal(count(archive,'maintenance_backups'),1);
}));
test('unexpected storage-stage failure remains a failed receipt without raw exception content',()=>fixture(async({archive,run})=>{
 const result=await run('fatal',{collect:async()=>{throw Error('private details');}});assert.equal(result.receipt.state,'failed');assert.equal(step(result,'collect','failure').error,'stage-failed');assert.ok(!JSON.stringify(result).includes('private details'));assert.equal(count(archive,'maintenance_runs'),1);
}));
test('host lock prevents overlapping runner without deleting lock file',{skip:process.platform!=='linux'},()=>{
 const dir=mkdtempSync(join(tmpdir(),'modelaka-lock-')),script=fileURLToPath(new URL('../scripts/run-knowledge.sh',import.meta.url));
 try{const r=spawnSync('flock',['-n',join(dir,'maintenance.lock'),'sh',script,'--directory',dir],{encoding:'utf8'});assert.equal(r.status,75,r.stderr);}
 finally{rmSync(dir,{recursive:true,force:true});}
});
