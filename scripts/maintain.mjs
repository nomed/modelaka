#!/usr/bin/env node
// Read-only proposal engine. No agent execution, credential access, or Git writes.
import {readFileSync, readdirSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {validateHarnessFile, checkEvidenceFiles} from './validate.mjs';
import {UPSTREAM_CATALOG_URL, canonicalIndex, providerStatusIndex} from './upstream.mjs';
import {validateGuidance} from './guidance.mjs';

const record = x => x !== null && typeof x === 'object' && !Array.isArray(x);
const fields = (x, names) => record(x) && Object.keys(x).sort().join() === [...names].sort().join();
const key = (...parts) => JSON.stringify(parts);
const cmp = (a,b) => a < b ? -1 : a > b ? 1 : 0;
const digest = x => createHash('sha256').update(x).digest('hex');
const fail = msg => { throw new Error(msg); };
const realDate = (x,today) => typeof x === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(x) && !Number.isNaN(Date.parse(x)) && new Date(x).toISOString().slice(0,10) === x && x <= today;
const privatePattern = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}|\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b|\b(?:ghp_|github_pat_|sk-ant-|sk-proj-)[A-Za-z0-9_-]+/i;
const safeId = (x,max=256) => typeof x === 'string' && x.trim().length > 0 && x.length <= max && !/[\u0000-\u001f\u007f]/.test(x) && !privatePattern.test(x);
const sourceCheck = (doc,today,dir) => {
  if (typeof doc.harness !== 'string' || privatePattern.test(doc.harness)) fail('invalid catalog observation or evidence');
  for (const e of doc.entries) for (const source of e.sources) {
    if (typeof source !== 'string') fail('invalid catalog observation or evidence');
    let decoded; try { decoded=decodeURIComponent(source); } catch { fail('invalid catalog observation or evidence'); }
    if (privatePattern.test(decoded)) fail('invalid catalog observation or evidence');
  }
  const docs = [[`${doc.harness}.json`,doc]];
  if (validateHarnessFile(docs[0][0],doc,{today}).length || (dir && checkEvidenceFiles(docs,dir).length)) fail('invalid catalog observation or evidence');
};
const candidate = (id,version,source,observed=null) => ({
  nativeModelId:id, kind:'unknown', canonicalModelId:null, status:'unknown',
  harnessVersions:version === null ? [] : [version], observed, verified:null,
  summary:'Advertised agent selector; canonical identity not established.',
  useWhen:'Review the evidence before using this selector as a canonical routing target.', sources:[source]
});
function normalizeInputs(input,today,dir) {
  if (!fields(input,['observations','notices']) || !Array.isArray(input.observations) || !Array.isArray(input.notices)) fail('invalid proposal input');
  const scopes=new Set();
  const observations=input.observations.map(o=>{
    if (!fields(o,['harness','harnessVersion','date','method','source','completeness','nativeModelIds']) || !realDate(o.date,today) || !['acp-catalog','cli-catalog'].includes(o.method) || !['complete','partial','failed'].includes(o.completeness) || typeof o.harnessVersion !== 'string' || !Array.isArray(o.nativeModelIds) || !o.nativeModelIds.every(id=>safeId(id)) || new Set(o.nativeModelIds).size !== o.nativeModelIds.length || (o.completeness === 'failed' ? o.nativeModelIds.length !== 0 : o.nativeModelIds.length === 0)) fail('invalid observation');
    const scope=key(o.harness,o.harnessVersion);
    if (scopes.has(scope)) fail('duplicate observation scope'); scopes.add(scope);
    const observed={date:o.date,method:o.method,source:o.source};
    sourceCheck({harness:o.harness,entries:[candidate('validation-only',o.harnessVersion,o.source,observed)]},today,dir);
    return {...o,nativeModelIds:[...o.nativeModelIds].sort(cmp)};
  }).sort((a,b)=>cmp(key(a.harness,a.harnessVersion),key(b.harness,b.harnessVersion)));
  const notices=[]; const seen=new Set();
  for(const n of input.notices){
    if(!fields(n,['harness','harnessVersion','nativeModelId','date','type','source']) || !realDate(n.date,today) || !['release','addition','alias','deprecation','removal','change'].includes(n.type) || !(n.harnessVersion===null || typeof n.harnessVersion==='string') || !(safeId(n.nativeModelId) || (n.nativeModelId===null && ['release','change'].includes(n.type)))) fail('invalid vendor notice');
    sourceCheck({harness:n.harness,entries:[candidate(n.nativeModelId??'validation-only',n.harnessVersion,n.source)]},today,dir);
    const id=key(n.harness,n.harnessVersion,n.nativeModelId,n.date,n.type,n.source);
    if(!seen.has(id)){seen.add(id);notices.push({harness:n.harness,harnessVersion:n.harnessVersion,nativeModelId:n.nativeModelId,date:n.date,type:n.type,source:n.source});}
  }
  notices.sort((a,b)=>cmp(key(a.harness,a.harnessVersion,a.nativeModelId,a.date,a.type,a.source),key(b.harness,b.harnessVersion,b.nativeModelId,b.date,b.type,b.source)));
  return {observations,notices};
}
export function buildReport(docs,input,previous,current,{today=new Date().toISOString().slice(0,10),dir,guidanceModelIds=[]}={}){
  const rows=[];
  for(const [name,doc] of docs){
    if(validateHarnessFile(name,doc,{today}).length) fail('invalid baseline catalog');
    for(const e of doc.entries) rows.push({harness:doc.harness,entry:e});
  }
  if(dir && checkEvidenceFiles(docs,dir).length) fail('missing baseline evidence');
  const {observations,notices}=normalizeInputs(input,today,dir);
  const before=canonicalIndex(previous), after=canonicalIndex(current);
  const beforeProviders=providerStatusIndex(previous), afterProviders=providerStatusIndex(current);
  const newEntries=[],observationUpdates=[],missingCandidates=[],unresolved=[],skipped=[];
  for(const o of observations){
    const {harness,harnessVersion,date,method,source,completeness,nativeModelIds}=o;
    const sameHarness=rows.filter(r=>r.harness===harness).map(r=>r.entry);
    const scoped=sameHarness.filter(e=>e.harnessVersions[0]===harnessVersion);
    const index=new Map(scoped.map(e=>[e.nativeModelId,e]));
    const newest=scoped.map(e=>e.observed?.date??'').sort(cmp).at(-1)??'';
    if(completeness==='failed'||date<newest){skipped.push({harness,harnessVersion,date,reason:completeness==='failed'?'failed':'stale'});continue;}
    for(const id of nativeModelIds){
      const existing=index.get(id), observed={date,method,source};
      if(!existing){
        const prior=sameHarness.filter(e=>e.nativeModelId===id);
        newEntries.push({harness,reason:prior.length?'new-version':'new-selector',priorKinds:[...new Set(prior.map(e=>e.kind))].sort(cmp),entry:candidate(id,harnessVersion,source,observed)});
      } else {
        if(existing.kind==='unknown') unresolved.push({harness,harnessVersion,nativeModelId:id});
        if(!existing.observed||(date>=existing.observed.date&&(source!==existing.observed.source||method!==existing.observed.method))) observationUpdates.push({harness,harnessVersion,nativeModelId:id,observed,addSource:source});
      }
    }
    if(completeness==='complete'){
      const present=new Set(nativeModelIds);
      for(const e of [...scoped].sort((a,b)=>cmp(a.nativeModelId,b.nativeModelId))) if(e.observed&&e.status!=='removed'&&!present.has(e.nativeModelId)) missingCandidates.push({harness,harnessVersion,nativeModelId:e.nativeModelId,date,source,reason:'absent-in-one-complete-observation'});
    }
  }
  const addedIds=[...after.keys()].filter(x=>!before.has(x)).sort(cmp);
  const removedIds=[...before.keys()].filter(x=>!after.has(x)).sort(cmp);
  const providerStatusChanges=[...afterProviders.keys()].filter(x=>beforeProviders.has(x)&&beforeProviders.get(x).status!==afterProviders.get(x).status).sort(cmp).map(x=>({provider:afterProviders.get(x).provider,nativeModelId:afterProviders.get(x).nativeModelId,before:beforeProviders.get(x).status,after:afterProviders.get(x).status}));
  const exact=rows.filter(r=>r.entry.kind==='exact').sort((a,b)=>cmp(key(a.harness,a.entry.harnessVersions[0],a.entry.nativeModelId),key(b.harness,b.entry.harnessVersions[0],b.entry.nativeModelId)));
  const missingExactMappings=exact.filter(r=>!after.has(r.entry.canonicalModelId)).map(({harness,entry:e})=>({harness,harnessVersion:e.harnessVersions[0],nativeModelId:e.nativeModelId,canonicalModelId:e.canonicalModelId}));
  const missingGuidanceModels=[...new Set(guidanceModelIds)].filter(id=>!after.has(id)).sort(cmp);
  const review={newEntries,observationUpdates,missingCandidates,notices,missingExactMappings,missingGuidanceModels};
  // Stable proposal identity: refreshed evidence for the same selector is an update, not a new PR.
  const proposalKey={
    newEntries:newEntries.map(({harness,entry,reason})=>[harness,entry.harnessVersions[0],entry.nativeModelId,reason]),
    observationUpdates:observationUpdates.map(({harness,harnessVersion,nativeModelId})=>[harness,harnessVersion,nativeModelId]),
    missingCandidates:missingCandidates.map(({harness,harnessVersion,nativeModelId})=>[harness,harnessVersion,nativeModelId]),
    notices,missingExactMappings,missingGuidanceModels
  };
  return {schemaVersion:1,reviewRequired:Object.values(review).some(a=>a.length>0),reviewFingerprint:digest(JSON.stringify(proposalKey)),...review,unresolved,skipped,upstream:{addedIds,removedIds,providerStatusChanges}};
}

async function main(){
  const [inputPath,beforePath,afterPath,...rest]=process.argv.slice(2);
  if(!inputPath||!beforePath||!afterPath||rest.length) fail('usage: node scripts/maintain.mjs <input.json> <previous-models.dev.json> <current-models.dev.json|--online>');
  const dir=fileURLToPath(new URL('../data/',import.meta.url));
  const docs=readdirSync(dir).filter(f=>f.endsWith('.json')).sort(cmp).map(f=>[f,JSON.parse(readFileSync(join(dir,f),'utf8'))]);
  const input=JSON.parse(readFileSync(inputPath,'utf8'));
  const before=readFileSync(beforePath);
  let after;
  if(afterPath==='--online'){
    const res=await fetch(UPSTREAM_CATALOG_URL,{signal:AbortSignal.timeout(15000)});
    if(!res.ok) fail('models.dev HTTP failure');
    after=Buffer.from(await res.arrayBuffer());
  } else after=readFileSync(afterPath);
  const guidance=JSON.parse(readFileSync(new URL('../guidance.json',import.meta.url),'utf8'));
  if(validateGuidance(guidance).length) fail('invalid guidance');
  const report=buildReport(docs,input,JSON.parse(before.toString('utf8')),JSON.parse(after.toString('utf8')),{dir,guidanceModelIds:Object.keys(guidance.models)});
  console.log(JSON.stringify({...report,upstreamSnapshots:{previousSha256:digest(before),currentSha256:digest(after)}},null,2));
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
  try { await main(); } catch { console.error('BLOCKED: invalid/missing input, evidence, or upstream snapshot. No proposal emitted.'); process.exitCode=1; }
}
