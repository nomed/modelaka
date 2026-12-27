// Read-only internal projection. The evidence and extraction journals remain authoritative.
const cmp=(a,b)=>a<b?-1:a>b?1:0;
const modes=['fixture','offline-import','live'];
const accepted=new Set(['baseline','changed','unchanged','representation-only','envelope-changed']);
function capability(fields,keys){
 const reported=keys.map(key=>fields.get(key)).filter(f=>f?.state==='reported');
 const values=new Set(reported.map(f=>f.value));
 return {state:values.size>1?'conflict':values.size===1?'source-reported':'unknown',value:values.size===1?reported[0].value:null,evidence:reported.map(f=>({predicate:f.predicate,evidenceId:f.evidenceId,path:f.path,receiptId:f.receiptId}))};
}
export function projectProfiles(events,currentIds,mode){
 if(!modes.includes(mode))throw Error('Invalid profile mode');
 const byId=new Map(),seen=new Set(),current=new Set(currentIds);
 const get=id=>{if(typeof id!=='string'||!id.includes('/'))throw Error('Invalid model identity');if(!byId.has(id))byId.set(id,new Map());return byId.get(id);};
 let baseline=null;
 for(const e of events){
  if(e.mode!==mode||e.source!=='models-dev'||e.scope!=='catalog'||seen.has(e.receiptId))throw Error('Incompatible profile event');
  seen.add(e.receiptId);
  if(!accepted.has(e.kind))continue;
  if(e.kind==='baseline'&&baseline)throw Error('Repeated baseline');
  if(e.kind!=='baseline'&&!baseline)throw Error('Missing profile baseline');
  baseline={receiptId:e.receiptId,evidenceId:e.evidenceId,observedAt:e.observedAt};
  for(const c of e.claims){
   if(c.subject.kind!=='canonical-model'||c.method!=='source-reported'||c.reviewState!=='proposed'||c.evidenceId!==e.evidenceId)throw Error('Incompatible model claim');
   get(c.subject.id).set(c.predicate,{predicate:c.predicate,value:c.value,unit:c.unit,path:c.path,evidenceId:c.evidenceId,receiptId:e.receiptId,observedAt:e.observedAt,state:'reported',reviewState:'proposed'});
  }
  for(const r of e.review){
   if(r.subject.kind!=='canonical-model')throw Error('Incompatible review subject');
   const fields=get(r.subject.id);
   for(const [key,f] of fields)if(r.predicate===undefined||r.predicate===key)fields.set(key,{...f,state:'review-required',review:{reason:r.reason,evidenceId:e.evidenceId,receiptId:e.receiptId,observedAt:e.observedAt}});
  }
 }
 if(!baseline&&current.size)throw Error('Missing profile baseline');
 for(const id of current)get(id);
 const profiles=[...byId].sort(([a],[b])=>cmp(a,b)).map(([id,fields])=>{
  const present=current.has(id);
  if(!present)for(const [key,f] of fields)if(f.state==='reported')fields.set(key,{...f,state:'review-required',review:{reason:'subject-missing-candidate',...baseline}});
  return {canonicalModelId:id,presence:present?'source-present':'missing-candidate',reviewState:'proposed',fields:[...fields.values()].sort((a,b)=>cmp(a.predicate,b.predicate)),capabilities:{tools:capability(fields,['tool_call','capabilities.tools.supported']),reasoning:capability(fields,['reasoning','capabilities.reasoning.supported'])}};
 });
 return {baseline,profiles};
}
// Rebuild from the ordered, digest-checked journal. Explicit cap; never return a truncated projection as complete.
export function readProfiles(archive,extraction,{mode='live',asOf=new Date().toISOString(),maxEvents=5000}={}){
 if(!modes.includes(mode)||!Number.isInteger(maxEvents)||maxEvents<1||maxEvents>50000||!Number.isFinite(Date.parse(asOf))||new Date(asOf).toISOString()!==asOf)throw Error('Invalid profile query');
 const db=archive.db;
 db.exec('BEGIN');
 try{
  const args=['models-dev','catalog',mode,asOf];
  const where='a.source=? AND a.scope=? AND a.mode=? AND a.finished_at<=?';
  const counts=db.prepare('SELECT count(*) AS attempts,count(d.receipt_id) AS delta,count(x.receipt_id) AS extracted FROM attempts a LEFT JOIN delta_events d ON d.receipt_id=a.id LEFT JOIN extraction_events x ON x.receipt_id=a.id WHERE '+where).get(...args);
  if(counts.extracted>maxEvents)throw Error('Profile replay limit exceeded');
  const rows=db.prepare('SELECT a.id FROM attempts a JOIN extraction_events x ON x.receipt_id=a.id WHERE '+where+' ORDER BY a.finished_at,a.id').all(...args);
  const events=rows.map(({id})=>{const e=extraction.event(id);if(!e)throw Error('Missing extraction event');return e;});
  const baseline=events.filter(e=>accepted.has(e.kind)).at(-1);
  let currentIds=[];
  if(baseline){const ev=archive.evidence(baseline.evidenceId);if(!ev||ev.source!=='models-dev'||ev.scope!=='catalog')throw Error('Missing profile baseline evidence');currentIds=Object.keys(JSON.parse(ev.payload.toString('utf8')).models);}
  const projection=projectProfiles(events,currentIds,mode),sourceStatus=archive.status('models-dev','catalog',asOf,mode);
  const result={version:1,mode,asOf,reviewState:'proposed',sourceStatus,processing:{attempts:counts.attempts,pendingDelta:counts.attempts-counts.delta,pendingExtraction:counts.delta-counts.extracted,ambiguous:events.filter(e=>['late-review','overlap-review'].includes(e.kind)).length,processed:counts.extracted},...projection};
  db.exec('COMMIT');return result;
 }catch(e){db.exec('ROLLBACK');throw e;}
}
