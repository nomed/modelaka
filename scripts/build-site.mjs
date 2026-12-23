#!/usr/bin/env node
// Compose one mirrored static bundle: the website at the root and the pinned Explorer under explorer/.
// The same bytes are published to GitHub Pages and to the private portal, so every local link is relative.
import {mkdtempSync,rmSync,cpSync,readdirSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {buildExplorer} from './build-explorer.mjs';
import {build} from '../website/build.mjs';

export async function buildSite({apiPath,manifestPath,outDir,baseUrl=''}){
  const tmp=mkdtempSync(join(tmpdir(),'modelaka-site-'));
  try{
    // Build the website first so a bad base URL fails before outDir exists.
    const web=await build(join(tmp,'web'),{baseUrl,bundle:true});
    const result=buildExplorer({apiPath,manifestPath,outDir});
    try{
      // Only index.html collides: the website home replaces the Explorer redirect.
      for(const name of readdirSync(web))cpSync(join(web,name),join(resolve(outDir),name),{recursive:true,force:name==='index.html',errorOnExist:name!=='index.html'});
    }catch(err){rmSync(resolve(outDir),{recursive:true,force:true});throw err;}// never leave a half-built bundle
    if(!baseUrl)console.warn('Note: no --base-url, so no canonical link is emitted (preview build).');
    return {...result,baseUrl};
  }finally{rmSync(tmp,{recursive:true,force:true});}
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
  try{
    const args=process.argv.slice(2),at=args.indexOf('--base-url'),baseUrl=at<0?'':args[at+1],rest=args.filter((_,i)=>at<0||(i!==at&&i!==at+1));
    const [apiPath,manifestPath,outDir]=rest;
    if(rest.length!==3||(at>=0&&(!baseUrl||baseUrl.startsWith('-'))))throw Error('usage: node scripts/build-site.mjs <release-api.json> <manifest.json> <new-output-dir> [--base-url https://host/path/]');
    console.log(JSON.stringify(await buildSite({apiPath,manifestPath,outDir,baseUrl}),null,2));
  }catch(err){console.error('FAIL: '+err.message);process.exitCode=1;}
}
