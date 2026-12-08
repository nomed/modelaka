// Pure model-first discovery. No execution, scoring, or entitlement inference.
export function discover(catalog,query){
  if(!catalog||catalog.schemaVersion!==1||!catalog.taskTypes||!catalog.modelGuidance)throw Error('invalid catalog');
  if(!query||!Object.hasOwn(catalog.taskTypes,query.task))throw Error('unknown task');
  if(!['bounded','standard','complex'].includes(query.complexity))throw Error('invalid complexity');
  if(!['quality','balanced','efficiency'].includes(query.priority))throw Error('invalid priority');
  const results=[];
  for(const [canonicalModelId,profile] of Object.entries(catalog.modelGuidance)){
    const recommendations=profile.recommendations.filter(r=>r.task===query.task&&r.complexity===query.complexity&&r.priority===query.priority);
    if(!recommendations.length)continue;
    const verifiedBindings=[];
    for(const [harness,agent] of Object.entries(catalog.agents??{})){
      for(const row of agent.entries??[]){
        if(row.kind!=='exact'||!row.verified||row.status!=='active'||row.canonicalModelId!==canonicalModelId||row.harnessVersions?.length!==1)continue;
        verifiedBindings.push({harness,nativeModelId:row.nativeModelId,harnessVersion:row.harnessVersions[0],verified:row.verified,sources:row.sources});
      }
    }
    verifiedBindings.sort((a,b)=>{const x=JSON.stringify([a.harness,a.nativeModelId,a.harnessVersion]),y=JSON.stringify([b.harness,b.nativeModelId,b.harnessVersion]);return x<y?-1:x>y?1:0;});
    results.push({canonicalModelId,evidence:{method:profile.method,reviewedOn:profile.reviewedOn,sources:profile.sources},recommendations,verifiedBindings});
  }
  results.sort((a,b)=>a.canonicalModelId<b.canonicalModelId?-1:a.canonicalModelId>b.canonicalModelId?1:0);
  return {query:{task:query.task,complexity:query.complexity,priority:query.priority},candidates:results,ranked:false,entitlementChecked:false};
}
