#!/usr/bin/env node
// Build a complete ART Projects preview bundle from the existing Website/Book/Explorer
// and append the single canonical Modelaka Atlas feed. Never publish the feed alone:
// nomed-publish replaces the whole project channel atomically.
import {mkdirSync,copyFileSync,readFileSync,existsSync,rmSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {join,resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {buildSite} from './build-site.mjs';

const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const source=join(root,'atlas/model.json');
const digest=bytes=>createHash('sha256').update(bytes).digest('hex');

export function stageAtlasFeed(outDir,register=source){
  const out=resolve(outDir);
  if(!existsSync(join(out,'index.html')))throw new Error('Complete Website bundle required: index.html is missing at the output root');
  const bytes=readFileSync(register);
  const model=JSON.parse(bytes);
  if(model.model!=='atlas-ui-model-v1'||model.product?.id!=='modelaka')throw new Error('Wrong Atlas feed identity');
  if(!['proposed','accepted'].includes(model.scope?.status))throw new Error('Unknown scope status; review the publication gate before staging');
  if(model.scope.status==='accepted'&&!(model.scope.approval?.reference&&model.scope.approval?.date&&Number.isInteger(model.scope.approval?.denominator)))throw new Error('An accepted scope needs an approval reference, date and denominator');
  if(!model.releases?.source?.revision||!model.releases?.published?.version)throw new Error('Source and published release provenance are required');
  const features=model.families.reduce((n,f)=>n+f.capabilities.reduce((m,c)=>m+c.features.length,0),0);
  if(model.scope.status==='accepted'&&model.scope.approval.denominator!==features)throw new Error(`Accepted denominator ${model.scope.approval.denominator} differs from the ${features} registered features`);
  const target=join(out,'feed/model.json');
  if(existsSync(target))throw new Error('The site bundle already contains feed/model.json; refusing to overwrite it');
  mkdirSync(dirname(target),{recursive:true});
  copyFileSync(register,target);
  const staged=readFileSync(target);
  if(!staged.equals(bytes))throw new Error('Staged feed differs from the canonical Atlas register');
  return {path:'feed/model.json',bytes:staged.length,sha256:digest(staged),sourceSha256:digest(bytes),features,scope:model.scope.status};
}

export async function buildArtPreview({apiPath,manifestPath,outDir,baseUrl=''}){
  const out=resolve(outDir);
  if(existsSync(out))throw new Error('Output directory must be new: '+out);
  try{
    const result=await buildSite({apiPath,manifestPath,outDir:out,baseUrl});
    return {...result,atlasFeed:stageAtlasFeed(out)};
  }catch(error){
    rmSync(out,{recursive:true,force:true});
    throw new Error('ART preview build failed; incomplete output removed: '+error.message,{cause:error});
  }
}

if(process.argv[1]===fileURLToPath(import.meta.url)){
  try{
    const [apiPath,manifestPath,outDir]=process.argv.slice(2);
    if(!apiPath||!manifestPath||!outDir||process.argv.length!==5)throw new Error('usage: node scripts/build-art-preview.mjs <release-api.json> <release-manifest.json> <new-output-dir>');
    console.log(JSON.stringify(await buildArtPreview({apiPath,manifestPath,outDir:resolve(outDir)}),null,2));
    console.log('Publish only the complete output directory; never publish feed/model.json by itself.');
  }catch(error){console.error('FAIL: '+error.message);process.exitCode=1;}
}
