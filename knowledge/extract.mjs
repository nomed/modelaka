import {createHash} from 'node:crypto';
const cmp=(a,b)=>a<b?-1:a>b?1:0;
const sorted=x=>Array.isArray(x)?x.map(sorted):x!==null&&typeof x==='object'?Object.fromEntries(Object.keys(x).sort(cmp).map(k=>[k,sorted(x[k])])):x;
const digest=x=>createHash('sha256').update(JSON.stringify(sorted(x))).digest('hex');
const ptr=parts=>'/'+parts.map(x=>String(x).replaceAll('~','~0').replaceAll('/','~1')).join('/');
const str=x=>typeof x==='string'&&x.length>0&&x.length<=256&&!/[\x00-\x1f\x7f]/.test(x);
const boolean=x=>typeof x==='boolean';
const integer=x=>Number.isSafeInteger(x)&&x>0;
const date=x=>typeof x==='string'&&/^\d{4}-\d\d(?:-\d\d)?$/.test(x);
const list=x=>Array.isArray(x)&&x.length<=256&&x.every(str);
const fields=[
 [['name'],str],[['family'],str],[['release_date'],date],[['knowledge'],date],[['last_updated'],date],
 [['open_weights'],boolean],[['attachment'],boolean],[['reasoning'],boolean],[['tool_call'],boolean],[['structured_output'],boolean],
 [['modalities','input'],list],[['modalities','output'],list],
 [['limit','context'],integer,'tokens'],[['limit','input'],integer,'tokens'],[['limit','output'],integer,'tokens'],
 [['capabilities','tools','supported'],boolean],[['capabilities','reasoning','supported'],boolean],
 [['capabilities','temperature'],boolean],[['capabilities','top_p'],boolean],[['capabilities','top_k'],boolean]
];
const npmFields=[[['package'],str],[['latestVersion'],str],[['latestReleaseDate'],x=>typeof x==='string'&&Number.isFinite(Date.parse(x))],[['prereleases'],x=>Array.isArray(x)&&x.length<=256&&x.every(v=>v&&str(v.channel)&&str(v.version)&&Object.keys(v).length===2)]];
function valueAt(obj,path){for(const k of path){if(!obj||typeof obj!=='object'||!Object.hasOwn(obj,k))return undefined;obj=obj[k];}return obj;}
function facts(source,data,id){
 const model=source==='models-dev';
 const obj=model?valueAt(data,['models',id]):data?.package===id?data:undefined;
 if(!obj)return [];
 const root=model?['models',id]:[];
 return (model?fields:npmFields).flatMap(([path,check,unit])=>{
  const value=valueAt(obj,path);
  if(!check(value))return [];
  return [{predicate:path.join('.'),path:ptr([...root,...path]),value,unit:unit??null}];
 });
}
function entities(source,data){
 if(source==='models-dev')return Object.keys(data.models).sort(cmp);
 if(source==='npm-agent-releases')return [data.package];
 throw Error('Unsupported extraction source');
}
// Explicitly source-reported facts; no entailment, recommendations, or automatic retraction.
export function extractEvent(event,before,after){
 const {source,scope,mode,receiptId,evidenceId,previousEvidenceId,finishedAt,kind}=event;
 if(!['models-dev','npm-agent-releases'].includes(source))throw Error('Unsupported extraction source');
 const subjectKind=source==='models-dev'?'canonical-model':'agent-release';
 const result={version:1,source,scope,mode,receiptId,evidenceId,previousEvidenceId,observedAt:finishedAt,kind,claims:[],review:[]};
 if(!['baseline','changed'].includes(kind))return result;
 if(!after||(kind==='changed'&&!before))throw Error('Missing extraction evidence');
 const targets=kind==='baseline'?entities(source,after).map(id=>({kind:subjectKind,id,change:'added'})):event.changes.filter(x=>x.kind===subjectKind);
 for(const t of targets){
  const old=kind==='baseline'?[]:facts(source,before,t.id),next=facts(source,after,t.id);
  const oldMap=new Map(old.map(v=>[v.predicate,v])),nextMap=new Map(next.map(v=>[v.predicate,v]));
  for(const f of next){
   const prior=oldMap.get(f.predicate);
   if(prior&&digest(prior.value)===digest(f.value))continue;
   result.claims.push({subject:{kind:subjectKind,id:t.id},...f,evidenceId,previousEvidenceId,method:'source-reported',reviewState:'proposed'});
  }
  for(const f of old)if(!nextMap.has(f.predicate))result.review.push({subject:{kind:subjectKind,id:t.id},predicate:f.predicate,path:f.path,reason:t.change==='missing-candidate'?'subject-missing-candidate':'field-missing-or-invalid',previousEvidenceId,evidenceId});
  if(t.change==='missing-candidate'&&!old.length)result.review.push({subject:{kind:subjectKind,id:t.id},reason:'subject-missing-candidate',previousEvidenceId,evidenceId});
 }
 return result;
}
export class ExtractionJournal{
 constructor(archive,delta){
  this.archive=archive;this.delta=delta;this.db=archive.db;
  this.db.exec('BEGIN IMMEDIATE');
  try{this.db.exec('CREATE TABLE IF NOT EXISTS extraction_meta(version INTEGER PRIMARY KEY CHECK(version=1)); INSERT OR IGNORE INTO extraction_meta VALUES(1); CREATE TABLE IF NOT EXISTS extraction_events(receipt_id TEXT PRIMARY KEY REFERENCES delta_events(receipt_id),body TEXT NOT NULL,digest TEXT NOT NULL);');
   if(this.db.prepare('SELECT version FROM extraction_meta').get()?.version!==1)throw Error('Unsupported extraction schema');
   this.db.exec('COMMIT');
  }catch(e){this.db.exec('ROLLBACK');throw e;}
 }
 event(id){const row=this.db.prepare('SELECT body,digest FROM extraction_events WHERE receipt_id=?').get(id);if(!row)return null;const body=JSON.parse(row.body);if(body.receiptId!==id||digest(body)!==row.digest)throw Error('Extraction integrity failure');return body;}
 evidence(id,event){
  const e=this.archive.evidence(id);
  if(!e||e.source!==event.source||e.scope!==event.scope)throw Error('Missing or incompatible extraction evidence');
  return JSON.parse(e.payload.toString('utf8'));
 }
 process(source,scope,mode='live',limit=20){
  this.delta.validate(source,scope,mode);
  if(!Number.isInteger(limit)||limit<1||limit>100)throw Error('Invalid batch size');
  this.db.exec('BEGIN IMMEDIATE');
  try{
   const pending=this.db.prepare('SELECT a.id FROM attempts a JOIN delta_events d ON d.receipt_id=a.id WHERE a.source=? AND a.scope=? AND a.mode=? AND NOT EXISTS(SELECT 1 FROM extraction_events x WHERE x.receipt_id=a.id) ORDER BY a.finished_at,a.id LIMIT ?').all(source,scope,mode,limit);
   const events=[];
   for(const {id} of pending){
    const e=this.delta.event(id);
    if(!e||e.source!==source||e.scope!==scope||e.mode!==mode)throw Error('Incompatible delta event');
    const before=e.kind==='changed'?this.evidence(e.previousEvidenceId,e):null;
    const after=['baseline','changed'].includes(e.kind)?this.evidence(e.evidenceId,e):null;
    const result=extractEvent(e,before,after);
    this.db.prepare('INSERT INTO extraction_events VALUES(?,?,?)').run(id,JSON.stringify(result),digest(result));
    events.push({receiptId:id,kind:result.kind,claims:result.claims.length,review:result.review.length});
   }
   this.db.exec('COMMIT');return {events,moreMayRemain:events.length===limit};
  }catch(e){this.db.exec('ROLLBACK');throw e;}
 }
}
