import {randomUUID,createHash} from 'node:crypto';
const targets=[['models-dev','catalog'],['npm-agent-releases','codex-cli']];
const sha=x=>createHash('sha256').update(x).digest('hex');
const utc=x=>typeof x==='string'&&Number.isFinite(Date.parse(x))&&new Date(x).toISOString()===x;
const stages=['collect','delta','extract','review','integrity'];
// A single-flight host lock is mandatory for every writer. This journal is not a distributed lock.
export class MaintenanceJournal{
 constructor(archive){
  this.db=archive.db;
  this.db.exec(`BEGIN IMMEDIATE;
   CREATE TABLE IF NOT EXISTS maintenance_meta(version INTEGER PRIMARY KEY CHECK(version=1));
   INSERT OR IGNORE INTO maintenance_meta VALUES(1);
   CREATE TABLE IF NOT EXISTS maintenance_runs(id TEXT PRIMARY KEY,revision TEXT NOT NULL,mode TEXT NOT NULL CHECK(mode IN ('fixture','live')),started_at TEXT NOT NULL,finished_at TEXT,state TEXT NOT NULL CHECK(state IN ('running','ok','degraded','failed','interrupted')));
   CREATE TABLE IF NOT EXISTS maintenance_steps(run_id TEXT NOT NULL REFERENCES maintenance_runs(id),stage TEXT NOT NULL,scope TEXT NOT NULL,body TEXT NOT NULL,digest TEXT NOT NULL,PRIMARY KEY(run_id,stage,scope));
   CREATE TABLE IF NOT EXISTS maintenance_proposals(fingerprint TEXT PRIMARY KEY,body TEXT NOT NULL,digest TEXT NOT NULL,first_receipt TEXT NOT NULL REFERENCES delta_events(receipt_id));
   CREATE TABLE IF NOT EXISTS maintenance_proposal_links(receipt_id TEXT PRIMARY KEY REFERENCES delta_events(receipt_id),fingerprint TEXT REFERENCES maintenance_proposals(fingerprint));
   CREATE TABLE IF NOT EXISTS maintenance_backups(run_id TEXT PRIMARY KEY REFERENCES maintenance_runs(id),checked_at TEXT NOT NULL,body TEXT NOT NULL,digest TEXT NOT NULL);
   COMMIT;`);
  if(this.db.prepare('SELECT version FROM maintenance_meta').get()?.version!==1)throw Error('Unsupported maintenance schema');
 }
 start({id,revision,mode,now}){
  if(!/^[a-zA-Z0-9_-]{1,100}$/.test(id)||!/^[a-f0-9]{40}$/.test(revision)||!['fixture','live'].includes(mode)||!utc(now))throw Error('Invalid run identity');
  this.db.exec('BEGIN IMMEDIATE');
  try{
   // Only safe under the mandatory external single-flight lock; fixture runs are separate.
   const interrupted=this.db.prepare("UPDATE maintenance_runs SET state='interrupted',finished_at=? WHERE mode=? AND state='running'").run(now,mode).changes;
   this.db.prepare("INSERT INTO maintenance_runs VALUES(?,?,?,?,NULL,'running')").run(id,revision,mode,now);
   this.db.exec('COMMIT');return Number(interrupted);
  }catch(e){this.db.exec('ROLLBACK');throw e;}
 }
 step(id,stage,scope,body){
  if(!stages.includes(stage)||typeof scope!=='string')throw Error('Invalid maintenance step');
  const row=this.db.prepare('SELECT state FROM maintenance_runs WHERE id=?').get(id);
  if(row?.state!=='running')throw Error('Run not active');
  const json=JSON.stringify(body);
  this.db.prepare('INSERT INTO maintenance_steps VALUES(?,?,?,?,?)').run(id,stage,scope,json,sha(json));
 }
 finish(id,state,now){
  if(!['ok','degraded','failed'].includes(state)||!utc(now))throw Error('Invalid run completion');
  const result=this.db.prepare("UPDATE maintenance_runs SET state=?,finished_at=? WHERE id=? AND state='running' AND started_at<=?").run(state,now,id,now);
  if(Number(result.changes)!==1)throw Error('Run not active');
 }
 proposals(delta,source,scope,mode,limit){
  this.db.exec('BEGIN IMMEDIATE');
  try{
   const rows=this.db.prepare('SELECT a.id FROM attempts a JOIN delta_events d ON d.receipt_id=a.id WHERE a.source=? AND a.scope=? AND a.mode=? AND NOT EXISTS(SELECT 1 FROM maintenance_proposal_links p WHERE p.receipt_id=a.id) ORDER BY a.finished_at,a.id LIMIT ?').all(source,scope,mode,limit);
   let created=0,linked=0;
   for(const {id} of rows){
    const e=delta.event(id);if(!e||e.receiptId!==id||e.source!==source||e.scope!==scope||e.mode!==mode)throw Error('Incompatible review evidence');
    let fingerprint=null;
    if(['changed','late-review','overlap-review','envelope-changed'].includes(e.kind)){
     const body={source,scope,mode,kind:e.kind,changes:e.changes??[],...(e.kind==='changed'?{}:{previousEvidenceId:e.previousEvidenceId,evidenceId:e.evidenceId})};
     const json=JSON.stringify(body);fingerprint=sha(json);
     created+=Number(this.db.prepare('INSERT OR IGNORE INTO maintenance_proposals VALUES(?,?,?,?)').run(fingerprint,json,sha(json),id).changes);linked++;
    }
    this.db.prepare('INSERT INTO maintenance_proposal_links VALUES(?,?)').run(id,fingerprint);
   }
   this.db.exec('COMMIT');return {processed:rows.length,created,linked};
  }catch(e){this.db.exec('ROLLBACK');throw e;}
 }
 backupResult(id,checkedAt,body){
  if(!utc(checkedAt)||typeof body.verified!=='boolean')throw Error('Invalid backup receipt');
  const run=this.db.prepare('SELECT state FROM maintenance_runs WHERE id=?').get(id);
  if(!run||!['ok','degraded'].includes(run.state))throw Error('Run not complete');
  const json=JSON.stringify(body);this.db.prepare('INSERT INTO maintenance_backups VALUES(?,?,?,?)').run(id,checkedAt,json,sha(json));
 }
 receipt(id){
  const run=this.db.prepare('SELECT * FROM maintenance_runs WHERE id=?').get(id);
  if(!run)return null;
  const steps=this.db.prepare('SELECT stage,scope,body,digest FROM maintenance_steps WHERE run_id=? ORDER BY rowid').all(id).map(r=>{
   if(sha(r.body)!==r.digest)throw Error('Maintenance step integrity failure');
   return {stage:r.stage,scope:r.scope,...JSON.parse(r.body)};
  });
  return {...run,steps};
 }
}
function drain(process,limit,maxBatches){
 const counts={};let batches=0,processed=0,claims=0,review=0,changes=0;
 for(;batches<maxBatches;){
  const {events}=process();batches++;
  if(!Array.isArray(events)||events.length>limit)throw Error('Invalid batch');
  processed+=events.length;
  for(const e of events){counts[e.kind]=(counts[e.kind]??0)+1;claims+=e.claims??0;review+=e.review??0;changes+=e.changes?.length??0;}
  if(events.length<limit)break;
 }
 return {processed,batches,kinds:counts,claims,review,changes};
}
function pending(db,source,scope,mode,stage){
 const table=stage==='delta'?'delta_events':'extraction_events';
 const prerequisite=stage==='extract'?' AND EXISTS(SELECT 1 FROM delta_events d WHERE d.receipt_id=a.id)':'';
 return db.prepare('SELECT count(*) AS n FROM attempts a WHERE source=? AND scope=? AND mode=?'+prerequisite+' AND NOT EXISTS(SELECT 1 FROM '+table+' x WHERE x.receipt_id=a.id)').get(source,scope,mode).n;
}
export async function maintainOnce({archive,delta,extraction,collect,revision,mode='live',id=randomUUID(),now=()=>new Date().toISOString(),batchSize=20,maxBatches=5}){
 if(!Number.isInteger(batchSize)||batchSize<1||batchSize>100||!Number.isInteger(maxBatches)||maxBatches<1||maxBatches>20||typeof collect!=='function')throw Error('Invalid maintenance bounds');
 const journal=new MaintenanceJournal(archive),interrupted=journal.start({id,revision,mode,now:now()});
 let degraded=false,stage='integrity';
 try{
  archive.verify();
  for(const [source,scope] of targets){
   stage='collect';const r=await collect(source,scope),status=archive.status(source,scope,now(),mode);
   if(!r?.id||status.lastAttempt?.id!==r.id)throw Error('Acquisition receipt mismatch');
   const a=status.lastAttempt;
   if(a.outcome!=='success'||status.freshness!=='fresh')degraded=true;
   journal.step(id,stage,source,{scopeId:scope,receiptId:a.id,evidenceId:a.evidence_id??null,httpStatus:a.http_status??null,rawDigest:a.raw_digest??null,outcome:a.outcome,error:a.error??null,lastSuccessAt:status.lastSuccess?.finished_at??null,freshness:status.freshness});
  }
  // Even after network failures, drain previously committed receipts; never replace the baseline with an error.
  for(const [source,scope] of targets){
   stage='delta';const d=drain(()=>delta.process(source,scope,mode,batchSize),batchSize,maxBatches),deltaPending=pending(archive.db,source,scope,mode,stage);
   if(deltaPending||d.kinds['late-review']||d.kinds['overlap-review'])degraded=true;
   journal.step(id,stage,source,{scopeId:scope,...d,pending:deltaPending});
   stage='extract';const e=drain(()=>extraction.process(source,scope,mode,batchSize),batchSize,maxBatches),extractionPending=pending(archive.db,source,scope,mode,stage);
   if(extractionPending)degraded=true;
   journal.step(id,stage,source,{scopeId:scope,...e,pending:extractionPending});
  }
  for(const [source,scope] of targets){
   stage='review';let processed=0,created=0,linked=0;
   for(let i=0;i<maxBatches;i++){const p=journal.proposals(delta,source,scope,mode,batchSize);processed+=p.processed;created+=p.created;linked+=p.linked;if(p.processed<batchSize)break;}
   const pendingReview=archive.db.prepare('SELECT count(*) AS n FROM attempts a JOIN delta_events d ON d.receipt_id=a.id WHERE a.source=? AND a.scope=? AND a.mode=? AND NOT EXISTS(SELECT 1 FROM maintenance_proposal_links p WHERE p.receipt_id=a.id)').get(source,scope,mode).n;
   if(pendingReview)degraded=true;
   journal.step(id,stage,source,{scopeId:scope,processed,created,linked,pending:pendingReview});
  }
  stage='integrity';journal.step(id,stage,'archive',{counts:archive.verify()});
  journal.finish(id,degraded?'degraded':'ok',now());
 }catch{
  // No raw exception messages, URLs, paths or source contents enter the receipt.
  journal.step(id,stage,'failure',{error:'stage-failed'});
  journal.finish(id,'failed',now());
 }
 return {interruptedRuns:interrupted,receipt:journal.receipt(id)};
}
