// Compare candidates for one exact workload. No universal model ranking.
import {recommend} from './recommend.mjs';
import {createHash} from 'node:crypto';
const cmp=(a,b)=>a<b?-1:a>b?1:0;
const canonical=x=>Array.isArray(x)?x.map(canonical):x!==null&&typeof x==='object'?Object.fromEntries(Object.keys(x).sort(cmp).map(k=>[k,canonical(x[k])])):x;
const digest=x=>createHash('sha256').update(JSON.stringify(canonical(x))).digest('hex');
export function compareCandidates(catalog,query,{asOf,reviewWindowDays=30,requirements={},profiles=null,benchmarks=null,agent=null}={}){
 if(typeof asOf!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(asOf)||!Number.isFinite(Date.parse(asOf))||new Date(asOf).toISOString().slice(0,10)!==asOf||!Number.isSafeInteger(reviewWindowDays)||reviewWindowDays<1)throw Error('Invalid comparison policy');
 if(!query||!['task','complexity','priority'].every(k=>typeof query[k]==='string'&&query[k]!=='all'))throw Error('Exact workload required');
 const result=recommend(catalog,query,{requirements,profiles,benchmarks,agent});
 const decorate=c=>{
  const reviewed=c.evidence.reviewedOn;
  const valid=typeof reviewed==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(reviewed)&&Number.isFinite(Date.parse(reviewed))&&new Date(reviewed).toISOString().slice(0,10)===reviewed&&reviewed<=asOf;
  const ageDays=valid?(Date.parse(asOf)-Date.parse(reviewed))/86400000:null;
  const freshness=ageDays===null?'unknown':ageDays>reviewWindowDays?'review-overdue':'within-review-window';
  const claimLinked=c.recommendations.every(r=>r.evidence?.method==='vendor-guidance'&&c.evidence.sources?.includes(r.evidence.source)&&typeof r.evidence.locator==='string'&&r.evidence.locator.trim()&&typeof r.evidence.limitations==='string'&&r.evidence.limitations.trim());
  const blockers=['matched-workload-measurements-missing','account-entitlement-not-checked'];
  if(!claimLinked)blockers.push('claim-provenance-incomplete');
  if(freshness!=='within-review-window')blockers.push('guidance-review-required');
  if(c.match!=='exact')blockers.push('outside-exact-workload');
  if(c.capabilityState==='source-reported-mismatch'||c.capabilityState==='unresolved')blockers.push('capability-requirements-not-established');
  if(!c.verifiedBindings.length)blockers.push('verified-binding-missing');
  return {...c,guidanceQuality:{claimLinked,freshness,ageDays},comparisonBlockers:blockers,measuredQuality:null,measuredLatencyMs:null,costPerAcceptedResult:null,comparisonEligible:false};
 };
 const exact=result.exact.map(decorate),related=result.related.map(decorate);
 return {version:1,asOf,reviewWindowDays,catalogDigest:digest(catalog),query:result.query,requirements,agent,exact,related,state:result.state,decision:'abstain-from-ranking',reason:'No matched reviewed workload measurements supplied',ranked:false,entitlementChecked:false,automaticExecutionEligible:false};
}
