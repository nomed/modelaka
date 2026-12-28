#!/usr/bin/env node
// Package a static site from a separately downloaded, pinned release artifact.
import {readFileSync,mkdirSync,copyFileSync,writeFileSync,statSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {resolve,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {catalogInfo} from '../explorer/catalog.mjs';

const ROOT=fileURLToPath(new URL('../',import.meta.url));
export const explorerFiles=['explorer/index.html','explorer/style.css','explorer/app.mjs','explorer/sample.mjs','explorer/view.mjs','explorer/strings.mjs','explorer/catalog.mjs','scripts/discover.mjs','scripts/guidance.mjs','knowledge/quality.mjs','knowledge/lifecycle.mjs','knowledge/lifecycle.json','knowledge/coverage.mjs','knowledge/guidance-gaps.json'];
export function buildExplorer({apiPath,manifestPath,outDir,root=ROOT}){
  if(statSync(apiPath).size>20*1024*1024)throw Error('Catalog exceeds the 20 MB limit');
  const bytes=readFileSync(apiPath),manifestBytes=readFileSync(manifestPath);
  const catalog=JSON.parse(bytes.toString('utf8')),manifest=JSON.parse(manifestBytes.toString('utf8'));
  const info=catalogInfo(catalog),digest=createHash('sha256').update(bytes).digest('hex');
  if(!info.version||manifest?.schemaVersion!==1||manifest.version!==info.version||manifest.sourceCommit!==info.sourceCommit||manifest.artifacts?.['api.json']!==digest)throw Error('Release identity or API digest does not match manifest');
  const files=explorerFiles;
  for(const file of files)if(!statSync(join(root,file)).isFile())throw Error('Missing site file: '+file);
  const out=resolve(outDir);
  // Refuse existing directories: never overwrite an existing deployment or source checkout.
  mkdirSync(out);
  mkdirSync(join(out,'explorer'));mkdirSync(join(out,'scripts'));mkdirSync(join(out,'knowledge'));
  for(const file of files)copyFileSync(join(root,file),join(out,file));
  writeFileSync(join(out,'api.json'),bytes);writeFileSync(join(out,'manifest.json'),manifestBytes);
  writeFileSync(join(out,'index.html'),'<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta http-equiv="refresh" content="0; url=explorer/"><title>modelaka</title><a href="explorer/">Open the catalog explorer</a></html>\n');
  return {version:info.version,sourceCommit:info.sourceCommit,sha256:digest,outDir:out};
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
  try{const [apiPath,manifestPath,outDir,...rest]=process.argv.slice(2);if(!apiPath||!manifestPath||!outDir||rest.length)throw Error('usage: node scripts/build-explorer.mjs <release-api.json> <manifest.json> <new-output-dir>');console.log(JSON.stringify(buildExplorer({apiPath,manifestPath,outDir}),null,2));}
  catch(err){console.error('FAIL: '+err.message);process.exitCode=1;}
}
