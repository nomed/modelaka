#!/usr/bin/env node
import {readFileSync,readdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {join} from 'node:path';

const versionPattern=/^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-[0-9A-Za-z.-]+)?$/;
const validVersion=v=>typeof v==='string'&&versionPattern.test(v);
const stable=v=>validVersion(v)&&!v.includes('-');
const compare=(a,b)=>{
  const x=a.split('-')[0].split('.').map(Number),y=b.split('-')[0].split('.').map(Number);
  for(let i=0;i<3;i++) if(x[i]!==y[i]) return x[i]-y[i];
  return a<b?-1:a>b?1:0;
};
const newest=versions=>[...new Set(versions.filter(validVersion))].sort(compare).at(-1)??null;
export function releaseState(packument,entries,checkedAt){
  const tags=packument?.['dist-tags'];
  if(!tags||!stable(tags.latest)||!Object.hasOwn(packument.versions??{},tags.latest)) throw new Error('invalid stable release metadata');
  const latestVersion=tags.latest;
  const releasedAt=packument.time?.[latestVersion];
  if(typeof releasedAt!=='string'||!Number.isFinite(Date.parse(releasedAt))||Date.parse(releasedAt)>Date.parse(checkedAt)) throw new Error('invalid release timestamp');
  const prereleases=Object.entries(tags).filter(([channel,v])=>channel!=='latest'&&validVersion(v)&&!stable(v)&&Object.hasOwn(packument.versions,v)).sort(([a],[b])=>a<b?-1:a>b?1:0).map(([channel,version])=>({channel,version}));
  const scoped=entries.filter(e=>e.harnessVersions?.includes(latestVersion));
  const observed=scoped.filter(e=>e.observed!==null&&e.observed!==undefined).length;
  const verified=scoped.filter(e=>e.kind==='exact'&&e.verified).length;
  const known=entries.filter(e=>e.observed||e.verified);
  const latestCatalogVersion=newest(known.flatMap(e=>e.harnessVersions??[]));
  const latestVerifiedVersion=newest(entries.filter(e=>e.kind==='exact'&&e.verified).flatMap(e=>e.harnessVersions??[]));
  return {latestVersion,latestReleaseDate:new Date(releasedAt).toISOString(),latestCatalogVersion,latestVerifiedVersion,prereleases,lastCheckedAt:checkedAt,coverage:{state:scoped.length?'partial':'missing',documented:scoped.length,observed,verified,complete:null},requiresInventoryReview:!scoped.length||!verified||scoped.some(e=>e.kind==='unknown')};
}
export async function scan(sources,docs,{fetchImpl=fetch,checkedAt=new Date().toISOString()}={}){
  const agents={};
  for(const [id,source] of Object.entries(sources).sort(([a],[b])=>a<b?-1:a>b?1:0)){
    if(!/^[a-z0-9-]+$/.test(id)||!/^(@[a-z0-9-]+\/)?[a-z0-9-]+$/.test(source.package)) throw new Error('invalid source registry');
    const releaseSource='https://registry.npmjs.org/'+encodeURIComponent(source.package);
    try{
      const response=await fetchImpl(releaseSource,{signal:AbortSignal.timeout(15000),redirect:'error',headers:{accept:'application/json'}});
      if(!response.ok) throw new Error('registry unavailable');
      const p=await response.json();
      if(p.name!==source.package) throw new Error('package identity mismatch');
      agents[id]={releaseSource,releaseNotes:source.releaseNotes,...releaseState(p,docs[id]?.entries??[],checkedAt)};
    }catch{
      agents[id]={releaseSource,releaseNotes:source.releaseNotes,latestVersion:null,latestReleaseDate:null,latestCatalogVersion:null,latestVerifiedVersion:null,prereleases:[],lastCheckedAt:checkedAt,coverage:{state:'unknown',documented:null,observed:null,verified:null,complete:null},requiresInventoryReview:null,error:'release-check-blocked'};
    }
  }
  return {schemaVersion:1,checkedAt,agents};
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
  try{
    const root=fileURLToPath(new URL('../',import.meta.url));
    const sources=JSON.parse(readFileSync(join(root,'release-sources.json'),'utf8'));
    const docs=Object.fromEntries(readdirSync(join(root,'data')).filter(f=>f.endsWith('.json')).map(f=>{const d=JSON.parse(readFileSync(join(root,'data',f),'utf8'));return [d.harness,d];}));
    const report=await scan(sources,docs);
    process.stdout.write(JSON.stringify(report,null,2)+'\n');
    if(Object.values(report.agents).some(a=>a.error))process.exitCode=1;
  }catch{console.error('BLOCKED: invalid release scan input');process.exitCode=1;}
}
