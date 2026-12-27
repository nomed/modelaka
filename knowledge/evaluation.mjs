// Internal pilot: aggregate complete, matched evaluation cohorts.
// Inputs are trusted reviewed receipts, not proof of authenticity or entitlement.
const obj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const fields=(x,ks)=>obj(x)&&Object.keys(x).sort().join()===ks.slice().sort().join();
const id=x=>typeof x==='string'&&/^[A-Za-z0-9._:/-]{1,200}$/.test(x);
const hash=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
const count=x=>Number.isSafeInteger(x)&&x>=0;
const time=x=>typeof x==='string'&&Number.isFinite(Date.parse(x))&&new Date(x).toISOString()===x;
const sum=xs=>xs.reduce((a,b)=>{if(!Number.isSafeInteger(a+b))throw Error('Aggregate overflow');return a+b;},0);
const cmp=(a,b)=>a<b?-1:a>b?1:0;
const configKey=c=>JSON.stringify([c.modelId,c.modelRevision,c.harness,c.harnessVersion,c.effort]);
const wilson=(accepted,n)=>{const z=1.959963984540054,p=accepted/n,d=1+z*z/n,center=(p+z*z/(2*n))/d,half=z*Math.sqrt(p*(1-p)/n+z*z/(4*n*n))/d;return [Math.max(0,center-half),Math.min(1,center+half)];};
export function evaluationSummary(doc,{minReplicates=5}={}){
 if(!fields(doc,['version','mode','protocol','configurations','runs'])||doc.version!==1||!['fixture','reviewed-import'].includes(doc.mode)||!Number.isSafeInteger(minReplicates)||minReplicates<2)throw Error('Invalid evaluation document');
 const p=doc.protocol;
 if(!fields(p,['id','workloadDigest','rubricDigest','promptDigest','toolPolicyDigest','budgetDigest','replicates','currency'])||!id(p.id)||!['workloadDigest','rubricDigest','promptDigest','toolPolicyDigest','budgetDigest'].every(k=>hash(p[k]))||!Array.isArray(p.replicates)||!p.replicates.length||!p.replicates.every(id)||new Set(p.replicates).size!==p.replicates.length||!['USD','EUR'].includes(p.currency))throw Error('Invalid evaluation protocol');
 if(!Array.isArray(doc.configurations)||!doc.configurations.length||!Array.isArray(doc.runs))throw Error('Missing evaluation records');
 const configs=new Map();
 for(const c of doc.configurations){
  if(!fields(c,['id','modelId','modelRevision','harness','harnessVersion','effort'])||!Object.values(c).every(id)||!c.modelId.includes('/')||configs.has(c.id))throw Error('Invalid configuration');
  if([...configs.values()].some(v=>configKey(v)===configKey(c)))throw Error('Duplicate configuration');
  configs.set(c.id,c);
 }
 const seen=new Set(),attemptIds=new Set(),rows=new Map([...configs.keys()].map(k=>[k,[]]));
 for(const r of doc.runs){
  if(!fields(r,['configurationId','replicateId','receiptId','observedAt','outcome','attempts','reviewDigest'])||!configs.has(r.configurationId)||!p.replicates.includes(r.replicateId)||!id(r.receiptId)||!time(r.observedAt)||!hash(r.reviewDigest)||!['accepted','rejected','error'].includes(r.outcome)||!Array.isArray(r.attempts)||!r.attempts.length)throw Error('Invalid run');
  const key=JSON.stringify([r.configurationId,r.replicateId]);
  if(seen.has(key)||attemptIds.has(r.receiptId))throw Error('Duplicate run or receipt');
  seen.add(key);attemptIds.add(r.receiptId);
  for(const a of r.attempts){
   if(!fields(a,['id','durationMs','costMicros','inputTokens','outputTokens','cacheReadTokens'])||!id(a.id)||attemptIds.has(a.id)||!count(a.durationMs)||a.durationMs===0||!(a.costMicros===null||count(a.costMicros))||!['inputTokens','outputTokens','cacheReadTokens'].every(k=>count(a[k]))||a.cacheReadTokens>a.inputTokens)throw Error('Invalid attempt');
   attemptIds.add(a.id);
  }
  rows.get(r.configurationId).push(r);
 }
 const configurations=[...configs.values()].sort((a,b)=>cmp(a.id,b.id)).map(c=>{
  const rr=rows.get(c.id),aa=rr.flatMap(r=>r.attempts),accepted=rr.filter(r=>r.outcome==='accepted').length;
  const complete=p.replicates.every(x=>rr.some(r=>r.replicateId===x));
  const costKnown=aa.length>0&&aa.every(a=>a.costMicros!==null);
  const cost=costKnown?sum(aa.map(a=>a.costMicros)):null;
  const durationMs=sum(aa.map(a=>a.durationMs));
  return {configuration:c,planned:p.replicates.length,observed:rr.length,complete,accepted,rejected:rr.filter(r=>r.outcome==='rejected').length,errors:rr.filter(r=>r.outcome==='error').length,attempts:aa.length,retries:aa.length-rr.length,acceptanceRate:rr.length?accepted/rr.length:null,acceptanceWilson95:rr.length?wilson(accepted,rr.length):null,totalCostMicros:cost,costPerAcceptedResultMicros:cost!==null&&accepted>0?cost/accepted:null,totalAttemptDurationMs:durationMs,meanAttemptDurationPerRunMs:rr.length?durationMs/rr.length:null,inputTokens:sum(aa.map(a=>a.inputTokens)),outputTokens:sum(aa.map(a=>a.outputTokens)),cacheReadTokens:sum(aa.map(a=>a.cacheReadTokens)),missingReplicates:p.replicates.filter(x=>!rr.some(r=>r.replicateId===x))};
 });
 const blockers=[];
 if(doc.mode!=='reviewed-import')blockers.push('synthetic-fixture');
 if(configurations.length<2)blockers.push('multiple-configurations-required');
 if(p.replicates.length<minReplicates)blockers.push('insufficient-replicates');
 if(configurations.some(c=>!c.complete))blockers.push('incomplete-cohort');
 if(configurations.some(c=>c.totalCostMicros===null))blockers.push('cost-incomplete');
 if(configurations.some(c=>c.accepted===0))blockers.push('zero-accepted-results');
 return {version:1,mode:doc.mode,protocol:p,configurations,blockers,matchedCohort:blockers.filter(b=>!['synthetic-fixture','cost-incomplete','zero-accepted-results'].includes(b)).length===0,economicsReviewReady:blockers.length===0,provenanceIndependentlyVerified:false,ranked:false,automaticExecutionEligible:false};
}
