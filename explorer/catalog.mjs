// Pure, browser-compatible catalog view helpers. No network or execution.
export function catalogInfo(catalog) {
  if(!catalog||catalog.schemaVersion!==1||!catalog.agents||!catalog.taskTypes||!catalog.modelGuidance)throw Error('Unsupported catalog schema');
  const agents=Object.entries(catalog.agents);
  if(!agents.every(([id,a])=>typeof id==='string'&&Array.isArray(a.entries)&&a.entries.every(e=>typeof e.nativeModelId==='string'&&['exact','alias','unknown'].includes(e.kind)&&Array.isArray(e.harnessVersions))))throw Error('Invalid agent catalog');
  return {agents:agents.length,entries:agents.reduce((n,[,a])=>n+a.entries.length,0),exact:agents.reduce((n,[,a])=>n+a.entries.filter(e=>e.kind==='exact'&&e.verified).length,0),models:Object.keys(catalog.modelGuidance).length,version:catalog.version??null,sourceCommit:catalog.sourceCommit??null};
}

export function inventory(catalog,{agent='',version='',kind='',search=''}={}) {
  const needle=search.trim().toLowerCase();
  return Object.entries(catalog.agents).filter(([id])=>!agent||id===agent).flatMap(([harness,a])=>a.entries.filter(e=>(!kind||e.kind===kind)&&(!version||(version==='unscoped'?!e.harnessVersions.length:e.harnessVersions.includes(version)))&&(!needle||[harness,e.nativeModelId,e.canonicalModelId,e.summary].some(v=>typeof v==='string'&&v.toLowerCase().includes(needle)))).map(entry=>({harness,entry}))).sort((a,b)=>a.harness.localeCompare(b.harness)||a.entry.nativeModelId.localeCompare(b.entry.nativeModelId)||a.entry.harnessVersions.join().localeCompare(b.entry.harnessVersions.join()));
}

export function versionsFor(catalog,agent='') {
  return [...new Set(Object.entries(catalog.agents).filter(([id])=>!agent||id===agent).flatMap(([,a])=>a.entries.flatMap(e=>e.harnessVersions)))].sort((a,b)=>a.localeCompare(b,'en',{numeric:true}));
}

export function evidenceUrl(value,sourceCommit,baseUrl) {
  if(typeof value!=='string')return null;
  if(/^docs\/evidence\/[A-Za-z0-9._-]+\.md$/.test(value)){
    if(typeof sourceCommit==='string'&&/^[a-f0-9]{40}$/.test(sourceCommit))return 'https://github.com/nomed/modelaka/blob/'+sourceCommit+'/'+value;
    return new URL('../'+value,baseUrl).href;
  }
  try{const u=new URL(value);return u.protocol==='https:'&&!u.username&&!u.password?u.href:null;}catch{return null;}
}
