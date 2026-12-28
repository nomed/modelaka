// Compare what the catalog lists with what has task guidance, so that no model is left out silently.
// Names are compared only to find missing reviews: a match is never an identity or a binding.
export const GAP_REASONS=['shut-down','deprecated','superseded','product-label','not-documented'];
const DATE=/^\d{4}-\d{2}-\d{2}$/;
const ENTRY=['modelId','reason','note','source','reviewedOn'],AGENT=['agent','harnessVersion','entries','listDigest','reason','note','source','reviewedOn'],SELECTOR=['agent','names'];
const REASONS_AGENT=['historical'];
// A provider prefix is kept, so a same-named model of another provider is never taken as reviewed.
export const coverageKey=name=>String(name).trim().toLowerCase().replace(/[.\s_]+/g,'-');
// Detects a changed list, including a one-for-one replacement. FNV-1a: a change signal, not a security digest.
export function listDigest(entries){
  let h=0x811c9dc5;
  for(const c of new TextEncoder().encode(JSON.stringify(entries.map(e=>e.nativeModelId).sort())))h=Math.imul(h^c,0x01000193)>>>0;
  return h.toString(16).padStart(8,'0');
}
const fields=(value,names)=>value&&typeof value==='object'&&!Array.isArray(value)&&Object.keys(value).sort().join()===[...names].sort().join();
const date=(value,today)=>typeof value==='string'&&DATE.test(value)&&!Number.isNaN(Date.parse(value+'T00:00:00Z'))&&new Date(value+'T00:00:00Z').toISOString().slice(0,10)===value&&value<=today;
const text=value=>typeof value==='string'&&value.trim()!==''&&value.length<=280;
const source=value=>{if(value===null)return true;try{const u=new URL(value);return u.protocol==='https:'&&!u.username&&!u.password&&!u.search&&!u.hash;}catch{return false;}};

export function validateGaps(doc,{today=new Date().toISOString().slice(0,10)}={}){
  if(!fields(doc,['version','models','agents','selectors'])||doc.version!==1||![doc.models,doc.agents,doc.selectors].every(Array.isArray))return ['guidance gaps: expected {version:1, models, agents, selectors}'];
  const errors=[],seen=new Set();
  const once=(key,at)=>{if(seen.has(key))errors.push(at+': declared twice');seen.add(key);};
  const facts=(g,at,reasons)=>{
    if(!reasons.includes(g.reason))errors.push(at+': unknown reason');
    if(!text(g.note))errors.push(at+': note required (max 280)');
    if(!source(g.source))errors.push(at+': source must be null or a clean public HTTPS URL');
    if(!date(g.reviewedOn,today))errors.push(at+': invalid reviewedOn');
  };
  for(const [i,g] of doc.models.entries()){
    const at='guidance gaps: '+(g?.modelId??'model '+i);
    if(!fields(g,ENTRY)||!text(g.modelId)){errors.push(at+': invalid fields');continue;}
    once('model '+coverageKey(g.modelId),at);facts(g,at,GAP_REASONS);
  }
  for(const [i,g] of doc.agents.entries()){
    const at='guidance gaps: '+(g?.agent??'agent '+i);
    if(!fields(g,AGENT)||!text(g.agent)||!text(g.harnessVersion)||!Number.isInteger(g.entries)||g.entries<1||!/^[0-9a-f]{8}$/.test(g.listDigest)){errors.push(at+': invalid fields');continue;}
    once('agent '+g.agent,at);facts(g,at,REASONS_AGENT);
  }
  for(const [i,g] of doc.selectors.entries()){
    const at='guidance gaps: '+(g?.agent??'selector '+i)+' selectors';
    if(!fields(g,SELECTOR)||!text(g.agent)||!Array.isArray(g.names)||!g.names.length||!g.names.every(text)||new Set(g.names).size!==g.names.length){errors.push(at+': invalid fields');continue;}
    once('selectors '+g.agent,at);
  }
  return errors;
}

// catalog needs only {agents, modelGuidance}. Without gaps every unguided model is reported as undeclared.
export function guidanceCoverage(catalog,gaps={models:[],agents:[],selectors:[]}){
  // A listed name without a provider can only be compared by its bare name.
  const guided=new Set(Object.keys(catalog.modelGuidance).flatMap(id=>[coverageKey(id),coverageKey(id.split('/').at(-1))]));
  const declared=new Map(gaps.models.map(g=>[coverageKey(g.modelId),g])),groups=new Map(gaps.agents.map(g=>[g.agent,g])),selectors=new Map(gaps.selectors.map(g=>[g.agent,new Set(g.names)]));
  const found=new Map(),usedSelectors=new Set(),agents=[],changed=[];
  for(const [agent,{entries}] of Object.entries(catalog.agents)){
    const group=groups.get(agent);
    // The declaration covers one reviewed version and list; anything else needs a new review.
    if(group&&entries.length===group.entries&&listDigest(entries)===group.listDigest&&entries.every(e=>e.harnessVersions.length===1&&e.harnessVersions[0]===group.harnessVersion)){agents.push(group);continue;}
    if(group){changed.push(agent);continue;}
    for(const entry of entries){
      const name=entry.canonicalModelId??entry.nativeModelId;
      if(entry.kind==='alias'&&selectors.get(agent)?.has(name)){usedSelectors.add(agent+' '+name);continue;}
      const key=coverageKey(name),row=found.get(key)??{modelId:name,agents:[]};
      if(!row.agents.includes(agent))row.agents.push(agent);
      found.set(key,row);
    }
  }
  const covered=[],models=[],undeclared=[];
  for(const [key,row] of [...found].sort(([a],[b])=>a<b?-1:1)){
    if(guided.has(key))covered.push(row);
    else if(declared.has(key))models.push({...declared.get(key),agents:row.agents});
    else undeclared.push(row);
  }
  const stale=[
    ...[...declared].filter(([key])=>!found.has(key)||guided.has(key)).map(([,g])=>g.modelId),
    ...[...groups.keys()].filter(agent=>!Object.hasOwn(catalog.agents,agent)),
    ...[...selectors].flatMap(([agent,names])=>[...names].map(name=>agent+' '+name)).filter(name=>!usedSelectors.has(name))
  ];
  return {covered,models,agents,undeclared,changed,stale};
}

export function coverageErrors(catalog,gaps,options){
  const errors=validateGaps(gaps,options);
  if(errors.length)return errors;
  const c=guidanceCoverage(catalog,gaps);
  return [
    ...c.undeclared.map(m=>`${m.modelId} (${m.agents.join(', ')}): no guidance and no declared reason; add guidance or an entry in knowledge/guidance-gaps.json`),
    ...c.changed.map(agent=>`${agent}: version or list of names changed; review its declaration in knowledge/guidance-gaps.json`),
    ...c.stale.map(name=>`${name}: declared in knowledge/guidance-gaps.json but guided or no longer listed; remove the declaration`)
  ];
}
