#!/usr/bin/env node
// Compose one mirrored static bundle: the website, its Explorer page and the pinned release data it reads.
// The same bytes are published to GitHub Pages and to the private portal, so every local link is relative.
import {mkdtempSync,mkdirSync,rmSync,copyFileSync,constants,readFileSync,readdirSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {dirname,join,relative,resolve,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {buildExplorer} from './build-explorer.mjs';
import {build} from '../website/build.mjs';

// Website pages that replace a file of the standalone Explorer build. Any other overlap is a mistake.
const replaced=new Set(['index.html','explorer/index.html']);
const filesIn=dir=>readdirSync(dir,{withFileTypes:true}).flatMap(x=>x.isDirectory()?filesIn(join(dir,x.name)):[join(dir,x.name)]);
export async function buildSite({apiPath,manifestPath,outDir,baseUrl=''}){
  const tmp=mkdtempSync(join(tmpdir(),'modelaka-site-'));
  try{
    // Build the website first so a bad base URL fails before outDir exists.
    const web=await build(join(tmp,'web'),{baseUrl,catalog:JSON.parse(readFileSync(apiPath,'utf8')),bundle:true});
    const result=buildExplorer({apiPath,manifestPath,outDir});
    try{
      for(const file of filesIn(web)){
        const name=relative(web,file).split(sep).join('/'),target=join(resolve(outDir),name);
        mkdirSync(dirname(target),{recursive:true});copyFileSync(file,target,replaced.has(name)?0:constants.COPYFILE_EXCL);
      }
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
