// Pure, browser-compatible catalog view helpers. No network or execution.
const record=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const text=x=>typeof x==='string'&&x.trim().length>0;
const texts=x=>Array.isArray(x)&&x.length>0&&x.every(text);
const day=x=>typeof x==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&Number.isFinite(Date.parse(x))&&new Date(x).toISOString().slice(0,10)===x;
const version=x=>typeof x==='string'&&/^[0-9]+(?:\.[0-9]+){1,3}(?:-[0-9A-Za-z.]+)?$/.test(x);
const releaseTag=x=>typeof x==='string'&&/^v(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)$/.test(x);
const commit=x=>typeof x==='string'&&/^[a-f0-9]{40}$/.test(x);
const canonical=x=>typeof x==='string'&&/^[a-z0-9-]+\/[A-Za-z0-9._-]+$/.test(x);
const evidencePath=x=>typeof x==='string'&&/^docs\/evidence\/[a-z0-9][a-z0-9-]*\.md$/.test(x);
const publicUrl=x=>{
  if(typeof x!=='string'||/\s/.test(x))return false;
  try{const u=new URL(x);return u.protocol==='https:'&&!u.username&&!u.password&&!u.search&&!['localhost','127.0.0.1','[::1]'].includes(u.hostname);}catch{return false;}
};
const verified=x=>record(x)&&day(x.date)&&['acp-probe-native-record','provider-documentation'].includes(x.method);
const observed=x=>record(x)&&day(x.date)&&['acp-catalog','cli-catalog'].includes(x.method)&&text(x.source);
const nullableText=x=>x===null||text(x);

export function catalogInfo(catalog) {
  if(!record(catalog)||catalog.schemaVersion!==1||!record(catalog.agents)||!record(catalog.taskTypes)||!record(catalog.modelGuidance))throw Error('Unsupported catalog schema');
  if(!((catalog.version===null&&catalog.sourceCommit===null)||(releaseTag(catalog.version)&&commit(catalog.sourceCommit))))throw Error('Invalid release identity');
  const agents=Object.entries(catalog.agents);
  if(!agents.every(([id,a])=>text(id)&&record(a)&&Array.isArray(a.entries)&&a.entries.every(e=>record(e)&&text(e.nativeModelId)&&['exact','alias','unknown'].includes(e.kind)&&['active','deprecated','removed','unknown'].includes(e.status)&&Array.isArray(e.harnessVersions)&&e.harnessVersions.length<=1&&e.harnessVersions.every(version)&&text(e.summary)&&text(e.useWhen)&&texts(e.sources)&&e.sources.every(s=>publicUrl(s)||(!catalog.version&&evidencePath(s)))&&(e.harnessVersions.length===1||e.status==='unknown')&&(e.observed===null||(observed(e.observed)&&e.sources.includes(e.observed.source)&&e.harnessVersions.length===1))&&(e.kind==='exact'?(canonical(e.canonicalModelId)&&verified(e.verified)&&e.harnessVersions.length===1):(e.canonicalModelId===null&&e.verified===null)))))throw Error('Invalid agent catalog');
  for(const [,a] of agents){
    const seen=new Set(),kinds=new Map();
    for(const e of a.entries){
      const key=JSON.stringify([e.nativeModelId,e.harnessVersions[0]??null]);
      if(seen.has(key))throw Error('Duplicate native selector/version');seen.add(key);
      const group=kinds.get(e.nativeModelId)??new Set();group.add(e.kind);kinds.set(e.nativeModelId,group);
      if(group.has('alias')&&group.has('exact'))throw Error('Alias cannot also be exact');
    }
    const r=a.release;if(r!==undefined&&(!record(r)||!nullableText(r.latestVersion)||!nullableText(r.lastCheckedAt)||!nullableText(r.releaseSource)||!record(r.coverage)||!['unknown','missing','partial'].includes(r.coverage.state)||!(r.coverage.verified===null||(Number.isInteger(r.coverage.verified)&&r.coverage.verified>=0))))throw Error('Invalid release coverage');}
  if(!Object.keys(catalog.taskTypes).length||!Object.values(catalog.taskTypes).every(text))throw Error('Invalid task types');
  for(const [id,p] of Object.entries(catalog.modelGuidance)){
    if(!canonical(id)||!record(p)||p.method!=='vendor-guidance'||!day(p.reviewedOn)||!texts(p.sources)||!p.sources.every(publicUrl)||!Array.isArray(p.recommendations)||!p.recommendations.length||!p.recommendations.every(r=>record(r)&&text(r.task)&&Object.hasOwn(catalog.taskTypes,r.task)&&['bounded','standard','complex'].includes(r.complexity)&&['quality','balanced','efficiency'].includes(r.priority)&&text(r.rationale)&&[null,'low','medium','high','xhigh','max'].includes(r.reasoningEffort)))throw Error('Invalid model guidance');
    for(const r of p.recommendations)if(Object.hasOwn(r,'evidence')){
      const ev=r.evidence;
      if(!record(ev)||Object.keys(ev).sort().join()!=='limitations,locator,method,source'||ev.method!=='vendor-guidance'||!publicUrl(ev.source)||!p.sources.includes(ev.source)||!text(ev.locator)||ev.locator.length>280||!text(ev.limitations)||ev.limitations.length>500)throw Error('Invalid recommendation evidence');
    }
  }
  return {agents:agents.length,entries:agents.reduce((n,[,a])=>n+a.entries.length,0),exact:agents.reduce((n,[,a])=>n+a.entries.filter(e=>e.kind==='exact'&&e.verified).length,0),models:Object.keys(catalog.modelGuidance).length,version:catalog.version,sourceCommit:catalog.sourceCommit};
}

export function inventory(catalog,{agent='',version='',kind='',search=''}={}) {
  const needle=search.trim().toLowerCase();
  return Object.entries(catalog.agents).filter(([id])=>!agent||id===agent).flatMap(([harness,a])=>a.entries.filter(e=>(!kind||e.kind===kind)&&(!version||(version==='unscoped'?!e.harnessVersions.length:e.harnessVersions.includes(version)))&&(!needle||[harness,e.nativeModelId,e.canonicalModelId,e.summary].some(v=>typeof v==='string'&&v.toLowerCase().includes(needle)))).map(entry=>({harness,entry}))).sort((a,b)=>a.harness.localeCompare(b.harness)||a.entry.nativeModelId.localeCompare(b.entry.nativeModelId)||a.entry.harnessVersions.join().localeCompare(b.entry.harnessVersions.join()));
}

export function versionsFor(catalog,agent='') {
  return [...new Set(Object.entries(catalog.agents).filter(([id])=>!agent||id===agent).flatMap(([,a])=>a.entries.flatMap(e=>e.harnessVersions)))].sort((a,b)=>a.localeCompare(b,'en',{numeric:true}));
}

// Versions belong to one agent: without an agent only the unscoped entries can be filtered.
export function versionOptions(catalog,agent='') {
  const unscoped=Object.entries(catalog.agents).some(([id,a])=>(!agent||id===agent)&&a.entries.some(e=>!e.harnessVersions.length));
  return [...(unscoped?['unscoped']:[]),...(agent?versionsFor(catalog,agent):[])];
}

export function inventoryPage(rows,page,size=24){
  if(!Number.isInteger(size)||size<1)throw Error('Invalid page size');
  const pages=Math.max(1,Math.ceil(rows.length/size));
  const current=Math.min(pages,Math.max(1,Number.isInteger(page)?page:1));
  const start=(current-1)*size;
  return {page:current,pages,start:rows.length?start+1:0,end:Math.min(start+size,rows.length),rows:rows.slice(start,start+size)};
}

export function evidenceUrl(value,sourceCommit,baseUrl) {
  if(typeof value!=='string')return null;
  if(evidencePath(value)){
    if(commit(sourceCommit))return 'https://github.com/nomed/modelaka/blob/'+sourceCommit+'/'+value;
    return baseUrl?new URL('../'+value,baseUrl).href:null;
  }
  return publicUrl(value)?new URL(value).href:null;
}
