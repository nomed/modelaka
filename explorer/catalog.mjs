// Pure, browser-compatible catalog view helpers. No network or execution.
const record=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const text=x=>typeof x==='string'&&x.length>0;
const texts=x=>Array.isArray(x)&&x.every(text);
const day=x=>typeof x==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x);
const version=x=>typeof x==='string'&&/^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/.test(x);
const releaseTag=x=>typeof x==='string'&&/^v\d+\.\d+\.\d+$/.test(x);
const commit=x=>typeof x==='string'&&/^[a-f0-9]{40}$/.test(x);
const verified=x=>record(x)&&day(x.date)&&text(x.method);
const observed=x=>verified(x)&&text(x.source);
const nullableText=x=>x===null||text(x);

export function catalogInfo(catalog) {
  if(!record(catalog)||catalog.schemaVersion!==1||!record(catalog.agents)||!record(catalog.taskTypes)||!record(catalog.modelGuidance))throw Error('Unsupported catalog schema');
  if(!((catalog.version===null&&catalog.sourceCommit===null)||(releaseTag(catalog.version)&&commit(catalog.sourceCommit))))throw Error('Invalid release identity');
  const agents=Object.entries(catalog.agents);
  if(!agents.every(([id,a])=>text(id)&&record(a)&&Array.isArray(a.entries)&&a.entries.every(e=>record(e)&&text(e.nativeModelId)&&['exact','alias','unknown'].includes(e.kind)&&['active','deprecated','removed','unknown'].includes(e.status)&&Array.isArray(e.harnessVersions)&&e.harnessVersions.length<=1&&e.harnessVersions.every(version)&&text(e.summary)&&text(e.useWhen)&&texts(e.sources)&&(e.observed===null||(observed(e.observed)&&e.harnessVersions.length===1))&&(e.kind==='exact'?(text(e.canonicalModelId)&&verified(e.verified)&&e.harnessVersions.length===1):(e.canonicalModelId===null&&e.verified===null)))))throw Error('Invalid agent catalog');
  for(const [,a] of agents){const r=a.release;if(r!==undefined&&(!record(r)||!nullableText(r.latestVersion)||!nullableText(r.lastCheckedAt)||!nullableText(r.releaseSource)||!record(r.coverage)||!['unknown','missing','partial'].includes(r.coverage.state)||!(r.coverage.verified===null||(Number.isInteger(r.coverage.verified)&&r.coverage.verified>=0))))throw Error('Invalid release coverage');}
  if(!Object.keys(catalog.taskTypes).length||!Object.values(catalog.taskTypes).every(text))throw Error('Invalid task types');
  for(const [id,p] of Object.entries(catalog.modelGuidance)){
    if(!text(id)||!record(p)||!text(p.method)||!day(p.reviewedOn)||!texts(p.sources)||!Array.isArray(p.recommendations)||!p.recommendations.every(r=>record(r)&&text(r.task)&&Object.hasOwn(catalog.taskTypes,r.task)&&['bounded','standard','complex'].includes(r.complexity)&&['quality','balanced','efficiency'].includes(r.priority)&&text(r.rationale)&&nullableText(r.reasoningEffort)))throw Error('Invalid model guidance');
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

export function inventoryPage(rows,page,size=24){
  if(!Number.isInteger(size)||size<1)throw Error('Invalid page size');
  const pages=Math.max(1,Math.ceil(rows.length/size));
  const current=Math.min(pages,Math.max(1,Number.isInteger(page)?page:1));
  const start=(current-1)*size;
  return {page:current,pages,start:rows.length?start+1:0,end:Math.min(start+size,rows.length),rows:rows.slice(start,start+size)};
}

export function evidenceUrl(value,sourceCommit,baseUrl) {
  if(typeof value!=='string')return null;
  if(/^docs\/evidence\/[A-Za-z0-9._-]+\.md$/.test(value)){
    if(commit(sourceCommit))return 'https://github.com/nomed/modelaka/blob/'+sourceCommit+'/'+value;
    return new URL('../'+value,baseUrl).href;
  }
  try{const u=new URL(value);return u.protocol==='https:'&&!u.username&&!u.password?u.href:null;}catch{return null;}
}
