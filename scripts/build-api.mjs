#!/usr/bin/env node
// Generate a static, deterministic consumer artifact. No dependencies or network.
import {readFileSync,readdirSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {validateHarnessFile,checkEvidenceFiles} from './validate.mjs';
import {validateGuidance} from './guidance.mjs';
import {validateReleaseMetadata,coverage} from './release-metadata.mjs';

const cmp = (a,b) => a < b ? -1 : a > b ? 1 : 0;
const sortKeys = value => Array.isArray(value) ? value.map(sortKeys) : value !== null && typeof value === 'object' ?
  Object.fromEntries(Object.keys(value).sort(cmp).map(k=>[k,sortKeys(value[k])])) : value;
const key = (...parts) => JSON.stringify(parts);

export function buildCatalog(docs,guidance,{version=null,sourceCommit=null,today,releaseMetadata={schemaVersion:1,agents:{}}}={}) {
  if ((version === null) !== (sourceCommit === null) || (version !== null &&
    (typeof version !== 'string' || !/^v(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)$/.test(version) ||
     typeof sourceCommit !== 'string' || !/^[0-9a-f]{40}$/.test(sourceCommit)))) throw new Error('invalid release identity');
  if (validateGuidance(guidance,{today}).length) throw new Error('invalid guidance');
  const link = s => s.startsWith('../docs/evidence/') ?
    (sourceCommit === null ? s.slice(3) : 'https://github.com/nomed/modelaka/blob/'+sourceCommit+'/'+s.slice(3)) : s;
  validateReleaseMetadata(releaseMetadata,{today});
  const agents = Object.create(null);
  for (const [name,doc] of docs) {
    if (validateHarnessFile(name,doc,{today}).length) throw new Error('invalid harness catalog');
    if (Object.hasOwn(agents,doc.harness)) throw new Error('duplicate harness');
    agents[doc.harness] = {release:coverage(doc.entries,releaseMetadata.agents[doc.harness]??null),entries: doc.entries.map(e=>({...e,
      sources:e.sources.map(link).sort(cmp),
      observed:e.observed===null?null:{...e.observed,source:link(e.observed.source)}
    })).sort((a,b)=>cmp(key(a.nativeModelId,a.harnessVersions),key(b.nativeModelId,b.harnessVersions)))};
  }
  const modelGuidance = Object.fromEntries(Object.entries(guidance.models).map(([id,p])=>[id,{...p,
    sources:[...p.sources].sort(cmp),recommendations:[...p.recommendations].sort((a,b)=>cmp(key(a.task,a.complexity,a.priority),key(b.task,b.complexity,b.priority)))}]));
  return sortKeys({schemaVersion:1,version,sourceCommit,agents,taskTypes:guidance.taskTypes,modelGuidance});
}
export const serialize = catalog => JSON.stringify(catalog,null,2)+'\n';
if(process.argv[1]===fileURLToPath(import.meta.url)) {
  try {
    const args=process.argv.slice(2);
    const dir=fileURLToPath(new URL('../data/',import.meta.url));
    const docs=readdirSync(dir).filter(f=>f.endsWith('.json')).sort(cmp).map(f=>[f,JSON.parse(readFileSync(join(dir,f),'utf8'))]);
    const guidance=JSON.parse(readFileSync(new URL('../guidance.json',import.meta.url),'utf8'));
    const release=args.length===3&&args[0]==='--release';
    const check=args.length===1&&args[0]==='--check';
    if(args.length&&!check&&!release) throw new Error('usage: node scripts/build-api.mjs [--check | --release vX.Y.Z <commit-sha>]');
    const releaseMetadata=JSON.parse(readFileSync(new URL('../release-metadata.json',import.meta.url),'utf8'));
    const catalog=buildCatalog(docs,guidance,{releaseMetadata,...(release?{version:args[1],sourceCommit:args[2]}:{})});
    if(checkEvidenceFiles(docs,dir).length) throw new Error('missing local evidence');
    const output=serialize(catalog);
    if(check){
      if(readFileSync(new URL('../api.json',import.meta.url),'utf8')!==output) throw new Error('api.json is stale: regenerate with node scripts/build-api.mjs > api.json');
      console.log('OK: api.json matches reviewed source data');
    } else process.stdout.write(output);
  } catch(error) { console.error('FAIL: '+error.message); process.exitCode=1; }
}
