// Deterministic quality projection: coverage is not correctness, provenance is not validation.
import {validateGuidance} from '../scripts/guidance.mjs';
import {complexities,priorities} from '../scripts/discover.mjs';

export function guidanceQuality(guidance,{asOf,maxAgeDays=30}={}){
 const validDay=x=>typeof x==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&Number.isFinite(Date.parse(x))&&new Date(x).toISOString().slice(0,10)===x;
 if(!validDay(asOf)||!Number.isSafeInteger(maxAgeDays)||maxAgeDays<1)throw Error('Invalid quality policy');
 const errors=validateGuidance(guidance,{today:asOf});
 if(errors.length)throw Error('Invalid guidance: '+errors.join('; '));
 const cells=new Map(),profiles=[],findings=[];
 const cmp=(a,b)=>a<b?-1:a>b?1:0;
 const tasks=Object.keys(guidance.taskTypes).sort(cmp);
 for(const task of tasks)for(const complexity of complexities)for(const priority of priorities)cells.set(JSON.stringify([task,complexity,priority]),[]);
 let total=0,claimLinked=0,stale=0;
 for(const id of Object.keys(guidance.models).sort(cmp)){
  const p=guidance.models[id],ageDays=(Date.parse(asOf)-Date.parse(p.reviewedOn))/86400000;
  const freshness=ageDays>maxAgeDays?'stale':'within-review-window';
  let linked=0;
  for(const r of p.recommendations){
   total++;
   const hasClaim=Object.hasOwn(r,'evidence');
   if(hasClaim){linked++;claimLinked++;}
   if(freshness==='stale')stale++;
   const key=JSON.stringify([r.task,r.complexity,r.priority]);
   cells.get(key).push(id);
   const reasons=[];
   if(!hasClaim)reasons.push('missing-claim-evidence');
   if(freshness==='stale')reasons.push('profile-review-overdue');
   if(reasons.length)findings.push({modelId:id,task:r.task,complexity:r.complexity,priority:r.priority,reasons});
  }
  profiles.push({modelId:id,reviewedOn:p.reviewedOn,ageDays,freshness,recommendations:p.recommendations.length,claimLinked:linked,profileOnly:p.recommendations.length-linked});
 }
 findings.sort((a,b)=>cmp(JSON.stringify([a.modelId,a.task,a.complexity,a.priority]),JSON.stringify([b.modelId,b.task,b.complexity,b.priority])));
 const matrix=[...cells].map(([key,models])=>{const [task,complexity,priority]=JSON.parse(key);return {task,complexity,priority,models,state:models.length===0?'no-guidance':models.length===1?'single-candidate':'multiple-candidates'};});
 const covered=matrix.filter(c=>c.models.length>0).length;
 return {version:1,asOf,policy:{maxAgeDays},totals:{profiles:profiles.length,recommendations:total,claimLinked,profileOnly:total-claimLinked,overdueRecommendations:stale,cells:matrix.length,coveredCells:covered,emptyCells:matrix.length-covered,singleCandidateCells:matrix.filter(c=>c.models.length===1).length,multipleCandidateCells:matrix.filter(c=>c.models.length>1).length},profiles,findings,matrix,sourceReachabilityChecked:false,operationalValidationChecked:false,ranked:false};
}
