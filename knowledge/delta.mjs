import {createHash} from 'node:crypto';
const streams=[['models-dev','catalog'],['npm-agent-releases','codex-cli']];
const modes=['fixture','offline-import','live'];
const cmp=(a,b)=>a<b?-1:a>b?1:0;
const normalized=x=>Array.isArray(x)?x.map(normalized):x!==null&&typeof x==='object'?Object.fromEntries(Object.keys(x).sort(cmp).map(k=>[k,normalized(x[k])])):x;
const hash=x=>createHash('sha256').update(JSON.stringify(normalized(x))).digest('hex');
const same=(a,b)=>hash(a)===hash(b);
const key=(...parts)=>JSON.stringify(parts);
function entities(source,data){
 const result=new Map();
 const add=(kind,id,value)=>result.set(key(kind,id),{kind,id,value});
 if(source==='models-dev'){
  for(const [id,value] of Object.entries(data.models))add('canonical-model',id,value);
  for(const [provider,{models,...meta}] of Object.entries(data.providers)){
   add('provider',provider,meta);
   for(const [id,value] of Object.entries(models))add('offering',[provider,id],value);
  }
 }else if(source==='npm-agent-releases')add('agent-release',data.package,data);
 else throw Error('Unsupported source');
 return result;
}
export function compareEvidence(source,before,after){
 const a=entities(source,before),b=entities(source,after),changes=[];
 for(const k of [...new Set([...a.keys(),...b.keys()])].sort(cmp)){
  const old=a.get(k),next=b.get(k),{kind,id}=next??old;
  if(!old)changes.push({kind,id,change:'added',before:null,after:hash(next.value)});
  else if(!next)changes.push({kind,id,change:'missing-candidate',before:hash(old.value),after:null});
  else if(!same(old.value,next.value)){
   const fields=[...new Set([...Object.keys(old.value),...Object.keys(next.value)])].sort(cmp).filter(f=>!Object.hasOwn(old.value,f)||!Object.hasOwn(next.value,f)||!same(old.value[f],next.value[f]));
   changes.push({kind,id,change:'changed',fields,before:hash(old.value),after:hash(next.value)});
  }
 }
 return {changes,beforeCount:a.size,afterCount:b.size,semanticEqual:same(before,after)};
}
export class DeltaJournal{
 constructor(archive){
  this.archive=archive;this.db=archive.db;
  this.db.exec('BEGIN IMMEDIATE');
  try{this.db.exec(`CREATE TABLE IF NOT EXISTS delta_meta(version INTEGER PRIMARY KEY CHECK(version=1));
   INSERT OR IGNORE INTO delta_meta VALUES(1);
   CREATE TABLE IF NOT EXISTS delta_events(receipt_id TEXT PRIMARY KEY REFERENCES attempts(id), body TEXT NOT NULL, digest TEXT NOT NULL);
   CREATE TABLE IF NOT EXISTS delta_checkpoints(source TEXT NOT NULL, scope TEXT NOT NULL, mode TEXT NOT NULL, last_id TEXT NOT NULL REFERENCES attempts(id), baseline_id TEXT REFERENCES attempts(id), PRIMARY KEY(source,scope,mode));`);
   if(this.db.prepare('SELECT version FROM delta_meta').get()?.version!==1)throw Error('Unsupported delta schema');
   this.db.exec('COMMIT');
  }catch(e){this.db.exec('ROLLBACK');throw e;}
 }
 validate(source,scope,mode){if(!streams.some(x=>x[0]===source&&x[1]===scope)||!modes.includes(mode))throw Error('Invalid delta stream');}
 receipt(id){return id?this.db.prepare('SELECT * FROM attempts WHERE id=?').get(id):null;}
 checkpoint(source,scope,mode){this.validate(source,scope,mode);const row=this.db.prepare('SELECT last_id,baseline_id FROM delta_checkpoints WHERE source=? AND scope=? AND mode=?').get(source,scope,mode);return row?{last_id:row.last_id,baseline_id:row.baseline_id}:null;}
 event(id){const r=this.db.prepare('SELECT body,digest FROM delta_events WHERE receipt_id=?').get(id);if(!r)return null;const body=JSON.parse(r.body);if(hash(body)!==r.digest||body.receiptId!==id)throw Error('Delta integrity failure');return body;}
 readEvidence(id){const e=this.archive.evidence(id);if(!e)throw Error('Missing evidence');return JSON.parse(e.payload.toString('utf8'));}
 process(source,scope,mode='live',limit=20){
  this.validate(source,scope,mode);if(!Number.isInteger(limit)||limit<1||limit>100)throw Error('Invalid batch size');
  this.db.exec('BEGIN IMMEDIATE');
  try{
   const cp=this.checkpoint(source,scope,mode);let last=this.receipt(cp?.last_id),baseline=this.receipt(cp?.baseline_id);
   const pending=this.db.prepare('SELECT a.* FROM attempts a WHERE source=? AND scope=? AND mode=? AND NOT EXISTS(SELECT 1 FROM delta_events d WHERE d.receipt_id=a.id) ORDER BY finished_at,id LIMIT ?').all(source,scope,mode,limit),events=[];
   for(const r of pending){
    const event={version:1,source,scope,mode,receiptId:r.id,finishedAt:r.finished_at,previousEvidenceId:baseline?.evidence_id??null,evidenceId:r.evidence_id,kind:null,changes:[]};
    const late=last&&(r.finished_at<last.finished_at||(r.finished_at===last.finished_at&&r.id<last.id));
    if(late)event.kind='late-review';
    else{
     if(r.outcome==='error'){event.kind='failure';event.error=r.error;}
     else if(baseline&&r.evidence_id!==baseline.evidence_id&&(r.started_at<baseline.finished_at||r.http_status===304))event.kind='overlap-review';
     else{
      if(!baseline){event.kind='baseline';event.entityCount=entities(source,this.readEvidence(r.evidence_id)).size;}
      else if(r.evidence_id===baseline.evidence_id)event.kind='unchanged';
      else{
       const delta=compareEvidence(source,this.readEvidence(baseline.evidence_id),this.readEvidence(r.evidence_id));
       event.kind=delta.changes.length?'changed':delta.semanticEqual?'representation-only':'envelope-changed';event.changes=delta.changes;
      }
      baseline=r;
     }
     last=r;
    }
    this.db.prepare('INSERT INTO delta_events VALUES(?,?,?)').run(r.id,JSON.stringify(event),hash(event));events.push(event);
   }
   if(last)this.db.prepare('INSERT INTO delta_checkpoints VALUES(?,?,?,?,?) ON CONFLICT(source,scope,mode) DO UPDATE SET last_id=excluded.last_id,baseline_id=excluded.baseline_id').run(source,scope,mode,last.id,baseline?.id??null);
   this.db.exec('COMMIT');return {events,checkpoint:last?{last_id:last.id,baseline_id:baseline?.id??null}:null};
  }catch(e){this.db.exec('ROLLBACK');throw e;}
 }
}
