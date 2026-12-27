// Reviewed provider lifecycle observations, not account entitlement or inferred retirement.
// Keep upstream release metadata and this vendor-specific evidence separate.
const cmp=(a,b)=>a<b?-1:a>b?1:0;
const day=x=>typeof x==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&Number.isFinite(Date.parse(x))&&new Date(x).toISOString().slice(0,10)===x;
const id=x=>typeof x==='string'&&/^anthropic\/[A-Za-z0-9._-]+$/.test(x);
const text=x=>typeof x==='string'&&x.trim().length>0&&x.length<=280&&!/[\x00-\x1f\x7f]/.test(x);
const fields=(x,keys)=>x!==null&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).sort().join()===keys.sort().join();
const predicates=['releasedOn','status','retirementNotBefore','migrationTarget'];
const statuses=['active','active-legacy','deprecated','retired'];
function vendorUrl(x){
 if(typeof x!=='string')return false;
 try{const u=new URL(x);return u.protocol==='https:'&&['www.anthropic.com','platform.claude.com'].includes(u.hostname)&&!u.username&&!u.password&&!u.port&&!u.search&&!u.hash;}catch{return false;}
}
export function validateLifecycle(doc){
 if(!fields(doc,['version','scope','claims'])||doc.version!==1||doc.scope!=='anthropic-api'||!Array.isArray(doc.claims))throw Error('Invalid lifecycle document');
 const seen=new Set();
 for(const c of doc.claims){
  if(!fields(c,['modelId','predicate','value','source','locator','reviewedOn'])||!id(c.modelId)||!predicates.includes(c.predicate)||!vendorUrl(c.source)||!text(c.locator)||!day(c.reviewedOn))throw Error('Invalid lifecycle claim');
  const ok=c.predicate==='status'?statuses.includes(c.value):c.predicate==='migrationTarget'?id(c.value)&&c.value!==c.modelId:day(c.value)&&(c.predicate!=='releasedOn'||c.value<=c.reviewedOn);
  if(!ok)throw Error('Invalid lifecycle value');
  const key=JSON.stringify([c.modelId,c.predicate,c.value,c.source,c.locator,c.reviewedOn]);
  if(seen.has(key))throw Error('Duplicate lifecycle claim');
  seen.add(key);
 }
 return true;
}
export function lifecycleProjection(doc,{asOf,maxReviewAgeDays=30,modelIds=[]}={}){
 validateLifecycle(doc);
 if(!day(asOf)||!Number.isSafeInteger(maxReviewAgeDays)||maxReviewAgeDays<1||!Array.isArray(modelIds)||!modelIds.every(id))throw Error('Invalid lifecycle query');
 const claims=doc.claims.filter(c=>c.reviewedOn<=asOf);
 const ids=[...new Set([...modelIds,...claims.map(c=>c.modelId)])].sort(cmp);
 const models=ids.map(modelId=>{
  const history=claims.filter(c=>c.modelId===modelId).sort((a,b)=>cmp(JSON.stringify([a.predicate,a.reviewedOn,a.source,a.locator,a.value]),JSON.stringify([b.predicate,b.reviewedOn,b.source,b.locator,b.value])));
  const facts=Object.fromEntries(predicates.map(predicate=>{
   const relevant=history.filter(c=>c.predicate===predicate);
   if(!relevant.length)return [predicate,{state:'unknown',value:null,evidence:[]}];
   const reviewedOn=relevant.at(-1).reviewedOn;
   const evidence=relevant.filter(c=>c.reviewedOn===reviewedOn);
   const values=[...new Set(evidence.map(c=>c.value))];
   const ageDays=(Date.parse(asOf)-Date.parse(reviewedOn))/86400000;
   return [predicate,{state:values.length>1?'conflict':ageDays>maxReviewAgeDays?'review-overdue':'vendor-reported',value:values.length===1?values[0]:null,reviewedOn,ageDays,evidence}];
  }));
  return {modelId,facts,history};
 });
 return {version:1,scope:doc.scope,asOf,maxReviewAgeDays,models,entitlementChecked:false,retirementInferred:false};
}
