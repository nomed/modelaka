// K07: source-reported benchmark leads, not verified independent measurements.
const modes=['fixture','offline-import','live'];
const text=x=>typeof x==='string'&&x.trim().length>0&&x.length<=256&&!/[\x00-\x1f\x7f]/.test(x)?x:null;
const pointer=x=>x.replaceAll('~','~0').replaceAll('/','~1');
function publicReference(value){
 if(typeof value!=='string'||value.length>2048)return null;
 try{const u=new URL(value);return u.protocol==='https:'&&!u.username&&!u.password&&!u.search?u.href:null;}catch{return null;}
}
export function benchmarkLeads(catalog,context,{limit=50000}={}){
 if(!context||context.source!=='models-dev'||context.scope!=='catalog'||!modes.includes(context.mode)||!text(context.evidenceId)||!text(context.receiptId)||!Number.isFinite(Date.parse(context.observedAt))||!Number.isInteger(limit)||limit<1||limit>100000)throw Error('Invalid benchmark context');
 if(!catalog?.models||typeof catalog.models!=='object'||Array.isArray(catalog.models))throw Error('Invalid benchmark catalog');
 const records=[],issues=[];let scanned=0;
 for(const id of Object.keys(catalog.models).sort()){
  const model=catalog.models[id];
  if(!id.includes('/')||model?.id!==id)throw Error('Invalid model identity');
  if(model.benchmarks===undefined)continue;
  if(!Array.isArray(model.benchmarks)){issues.push({modelId:id,reason:'invalid-benchmark-array'});continue;}
  for(const [index,b] of model.benchmarks.entries()){
   if(++scanned>limit)throw Error('Benchmark row limit exceeded');
   const path='/models/'+pointer(id)+'/benchmarks/'+index;
   if(!b||!text(b.name)||typeof b.score!=='number'||!Number.isFinite(b.score)||!text(b.metric)){
    issues.push({modelId:id,path,reason:'invalid-measurement'});continue;
   }
   records.push({modelId:id,benchmark:text(b.name),version:text(b.version),metric:text(b.metric),score:b.score,
    variant:text(b.variant),harness:text(b.harness),reportedDate:text(b.date),reportedSource:publicReference(b.source),
    evidence:{...context,path},method:'upstream-reported',reviewState:'proposed',comparisonEligible:false,
    blockers:['independent-provenance-unverified','model-version-and-run-configuration-unverified','artifact-rights-unqualified']});
  }
 }
 return {version:1,records,issues,scanned};
}
export function readBenchmarkLeads(archive,delta,{mode='live',asOf=new Date().toISOString(),limit=50000}={}){
 if(!modes.includes(mode)||!Number.isFinite(Date.parse(asOf))||new Date(asOf).toISOString()!==asOf)throw Error('Invalid benchmark query');
 const db=archive.db;
 db.exec('BEGIN');
 try{
  const args=['models-dev','catalog',mode,asOf];
  const where='a.source=? AND a.scope=? AND a.mode=? AND a.finished_at<=?';
  const counts=db.prepare('SELECT count(*) AS attempts,count(d.receipt_id) AS processed FROM attempts a LEFT JOIN delta_events d ON d.receipt_id=a.id WHERE '+where).get(...args);
  const rows=db.prepare('SELECT a.id FROM attempts a JOIN delta_events d ON d.receipt_id=a.id WHERE '+where+' ORDER BY a.finished_at DESC,a.id DESC').iterate(...args);
  let baseline=null;
  for(const {id} of rows){
   const event=delta.event(id);
   if(!event||event.receiptId!==id||event.source!=='models-dev'||event.scope!=='catalog'||event.mode!==mode)throw Error('Incompatible benchmark delta');
   if(['baseline','changed','unchanged','representation-only','envelope-changed'].includes(event.kind)){baseline=event;break;}
  }
  let result={version:1,records:[],issues:[],scanned:0};
  if(baseline){
   const e=archive.evidence(baseline.evidenceId);
   if(!e||e.source!=='models-dev'||e.scope!=='catalog'||e.rights!=='attributed-snapshot')throw Error('Incompatible benchmark evidence');
   result=benchmarkLeads(JSON.parse(e.payload.toString('utf8')),{source:'models-dev',scope:'catalog',mode,evidenceId:baseline.evidenceId,receiptId:baseline.receiptId,observedAt:baseline.finishedAt},{limit});
  }
  const output={...result,mode,asOf,baseline,sourceStatus:archive.status('models-dev','catalog',asOf,mode),pendingDelta:counts.attempts-counts.processed};
  db.exec('COMMIT');return output;
 }catch(e){db.exec('ROLLBACK');throw e;}
}
