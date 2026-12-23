// Pure model-first discovery. No execution, scoring, or entitlement inference.
// A filter that is absent or 'all' matches every value; any other unknown value, including undefined, is an error.
export const complexities=['bounded','standard','complex'];
export const priorities=['quality','balanced','efficiency'];
export function discover(catalog,query){
  if(!catalog||catalog.schemaVersion!==1||!catalog.taskTypes||!catalog.modelGuidance)throw Error('invalid catalog');
  if(!query||typeof query!=='object'||Array.isArray(query))throw Error('invalid query');
  // A misspelled filter must fail, not count as missing and widen the result.
  const filters=['task','complexity','priority'],unknown=Object.keys(query).find(key=>!filters.includes(key));
  if(unknown!==undefined&&filters.some(key=>query[key]===undefined))throw Error('unknown filter: '+unknown);
  // A key set to undefined is a failed classification, not a choice of every value.
  const unset=filters.find(key=>Object.hasOwn(query,key)&&query[key]===undefined);
  if(unset)throw Error('undefined '+unset);
  const {task='all',complexity='all',priority='all'}=query;
  if(task!=='all'&&!Object.hasOwn(catalog.taskTypes,task))throw Error('unknown task');
  if(complexity!=='all'&&!complexities.includes(complexity))throw Error('invalid complexity');
  if(priority!=='all'&&!priorities.includes(priority))throw Error('invalid priority');
  const matches=(wanted,value)=>wanted==='all'||wanted===value;
  const results=[];
  for(const [canonicalModelId,profile] of Object.entries(catalog.modelGuidance)){
    const recommendations=profile.recommendations.filter(r=>matches(task,r.task)&&matches(complexity,r.complexity)&&matches(priority,r.priority));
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
  return {query:{task,complexity,priority},candidates:results,ranked:false,entitlementChecked:false};
}
