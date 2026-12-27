// Internal decision support, not routing. Preserve the existing discovery contract.
import {discover} from '../scripts/discover.mjs';
const object=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const keys=(x,allowed)=>object(x)&&Object.keys(x).every(k=>allowed.includes(k));
function validateRequirements(r){
 if(!keys(r,['tools','reasoning','minContextTokens']))throw Error('Invalid requirements');
 for(const k of ['tools','reasoning'])if(Object.hasOwn(r,k)&&r[k]!==true)throw Error('Capability requirement must be true');
 if(Object.hasOwn(r,'minContextTokens')&&(!Number.isSafeInteger(r.minContextTokens)||r.minContextTokens<1))throw Error('Invalid context requirement');
}
function assess(profile,requirements,usable){
 const checks=[];
 for(const [key,required] of Object.entries(requirements)){
  const field=key==='minContextTokens'?profile?.fields?.find(f=>f.predicate==='limit.context'):profile?.capabilities?.[key];
  const state=key==='minContextTokens'?field?.state==='reported'?'source-reported':field?.state:field?.state;
  const value=field?.value??null;
  const valid=key==='minContextTokens'?Number.isSafeInteger(value)&&value>0&&field?.unit==='tokens':typeof value==='boolean';
  let outcome='unknown';
  if(state==='conflict')outcome='conflict';
  else if(state==='review-required')outcome='review-required';
  else if(usable&&profile?.presence==='source-present'&&state==='source-reported'&&valid)outcome=(key==='minContextTokens'?value>=required:value===required)?'source-reports-match':'source-reports-mismatch';
  else if(field&&state==='source-reported')outcome='review-required';
  checks.push({requirement:key,required,reportedValue:value,outcome,evidence:field??null});
 }
 return checks;
}
export function recommend(catalog,query,{requirements={},profiles=null,benchmarks=null,agent=null}={}){
 if(!keys(query,['task','complexity','priority']))throw Error('Invalid recommendation query');
 validateRequirements(requirements);
 if(agent!==null&&(!keys(agent,['harness','version'])||typeof agent.harness!=='string'||!agent.harness||typeof agent.version!=='string'||!agent.version))throw Error('Exact agent scope required');
 const exact=discover(catalog,query),q=exact.query;
 const related=exact.candidates.length===0&&q.task!=='all'?discover(catalog,{task:q.task,complexity:'all',priority:'all'}).candidates:[];
 const profileUsable=profiles?.mode==='live'&&profiles?.baseline&&profiles.sourceStatus?.freshness==='fresh'&&profiles.sourceStatus?.condition==='ok'&&profiles.processing?.pendingDelta===0&&profiles.processing?.pendingExtraction===0&&profiles.processing?.ambiguous===0;
 const profileMap=new Map((profiles?.profiles??[]).map(p=>[p.canonicalModelId,p]));
 const benchmarkCompatible=Boolean(profiles?.baseline&&benchmarks?.baseline&&profiles.mode===benchmarks.mode&&profiles.baseline.evidenceId===benchmarks.baseline.evidenceId&&profiles.baseline.receiptId===benchmarks.baseline.receiptId);
 const decorate=(candidate,match)=>{
  const p=profileMap.get(candidate.canonicalModelId),checks=assess(p,requirements,profileUsable);
  const bindings=candidate.verifiedBindings.filter(b=>agent===null||(b.harness===agent.harness&&b.harnessVersion===agent.version));
  const benchmarkLeads=benchmarkCompatible?(benchmarks.records??[]).filter(b=>b.modelId===candidate.canonicalModelId&&b.comparisonEligible===false):[];
  return {...candidate,match,verifiedBindings:bindings,capabilityChecks:checks,capabilityState:!checks.length?'not-requested':checks.some(c=>c.outcome==='source-reports-mismatch')?'source-reported-mismatch':checks.every(c=>c.outcome==='source-reports-match')?'source-reported-match':'unresolved',benchmarkLeads,accessState:'not-checked',automaticExecutionEligible:false};
 };
 return {version:1,query:q,requirements,agent,catalogVersion:catalog.version??null,sourceCommit:catalog.sourceCommit??null,profileContext:{mode:profiles?.mode??null,baseline:profiles?.baseline??null,usableForSourceReportedChecks:Boolean(profileUsable),benchmarkCompatible},exact:exact.candidates.map(c=>decorate(c,'exact')),related:related.map(c=>decorate(c,'same-task-outside-filters')),state:exact.candidates.length?'exact-guidance':related.length?'related-guidance-only':'no-guidance',ranked:false,entitlementChecked:false,automaticExecutionEligible:false};
}
