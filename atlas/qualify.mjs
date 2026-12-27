// Qualify Modelaka's register against the exact shared ART Atlas UI revision.
// Accept either a Two repository root or its packages/atlas-ui directory. If the working
// tree differs, read the pinned files from the local Git object database without switching branches.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync,mkdirSync,copyFileSync,existsSync,rmSync,mkdtempSync} from 'node:fs';
import {resolve,join,basename} from 'node:path';
import {tmpdir} from 'node:os';
import {pathToFileURL} from 'node:url';
import {execFileSync} from 'node:child_process';

const pin='99fbe0e3b7b26804b9745be8c608ad6e3cf46727';
const blobs={
 'model.mjs':'3843877de4c4ee226e2f4a958bc830b1659f4d66',
 'render.mjs':'696c169009c3c4b644ff95e85089b938b01597f8',
 'progress.mjs':'9cd8af3b9d5878a08569efa197ce97f5ad623a07',
 'i18n.mjs':'94cade5ef6f8f4b6975bae136516d80cd8b01e0e',
 'app.mjs':'239cc51e47cc8c11c0261954b1fc0a3b18ab16c1',
 'style.css':'7e87273a4a7b0c35d4eac0afd3ec36baca0b3b1b'
};
const [source,out]=process.argv.slice(2);
if(!source||process.argv.length>4)throw Error('usage: node atlas/qualify.mjs <Two-repository-root-or-packages/atlas-ui> [new-local-preview-dir]');
const supplied=resolve(source);
const repoRoot=existsSync(join(supplied,'packages','atlas-ui'))?supplied:basename(supplied)==='atlas-ui'?resolve(supplied,'../..'):supplied;
const workingUI=basename(supplied)==='atlas-ui'?supplied:join(supplied,'packages/atlas-ui');
const stage=mkdtempSync(join(tmpdir(),'modelaka-atlas-ui-'));
const actual={};
try{
 // Only needed when a working file differs: a checkout with the pinned files qualifies offline.
 let pinReady=false;
 const ensurePin=()=>{
  if(pinReady)return;
  try{execFileSync('git',['-C',repoRoot,'cat-file','-e',pin+'^{commit}'],{stdio:'ignore'});}
  catch{
   try{execFileSync('git',['-C',repoRoot,'fetch','origin',pin],{stdio:['ignore',2,2]});}
   catch{throw Error('Pinned Two commit is not present locally and could not be fetched: '+pin);}
  }
  pinReady=true;
 };
 for(const [name,expected] of Object.entries(blobs)){
  let bytes=null;
  try{bytes=readFileSync(join(workingUI,name));}catch{}
  const hash=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
  if(!bytes||hash(bytes)!==expected){
   ensurePin();
   try{bytes=execFileSync('git',['-C',repoRoot,'show',pin+':packages/atlas-ui/'+name]);}
   catch{throw Error('Cannot read pinned shared Atlas file '+name+' from '+pin);}
  }
  actual[name]=hash(bytes);
  assert.equal(actual[name],expected,'pinned shared Atlas UI blob mismatch: '+name);
  writeFileSync(join(stage,name),bytes);
 }
 const load=name=>import(pathToFileURL(join(stage,name)).href);
 const {validate,journeyProblems,features,capabilities}=await load('model.mjs');
 const {render,ROUTES,E,parse}=await load('render.mjs');
 const css=readFileSync(join(stage,'style.css'),'utf8');
 assert.ok(css.includes(':focus-visible'),'shared UI has visible keyboard focus');
 assert.ok(css.includes('@media (max-width'),'shared UI has responsive breakpoints');
 const app=readFileSync(join(stage,'app.mjs'),'utf8');
 for(const token of ['hashchange','data-atlas-lang','data-atlas-theme','data-atlas-filter','ac.abort()','focus({ preventScroll: true })'])assert.ok(app.includes(token),'shared UI interaction contract: '+token);
 const bytes=readFileSync(new URL('./model.json',import.meta.url));
 const m=JSON.parse(bytes);
 assert.deepEqual(validate(m),[]);assert.deepEqual(journeyProblems(m.journey),[]);
 const leaves=features(m);
 const pages=[...ROUTES.map(route=>({route})),...leaves.map(f=>({route:'capabilities',query:{feature:f.id}})),...capabilities(m).filter(c=>!c.implicit).map(c=>({route:'capabilities',query:{cap:c.id}})),...m.families.flatMap(f=>['capabilities','evidence'].map(route=>({route,query:{family:f.id}})))];
 let renders=0,anchors=0,forms=0,controls=0;
 for(const lang of ['en','it'])for(const theme of ['light','dark','system'])for(const p of pages){
  const html=render(m,{...p,lang,theme,today:m.source.date,appVersion:'0.3.0'});
  assert.match(html,/<main id="atlas-main"/);assert.match(html,/<h1[ >]/);
  assert.ok(!html.includes('>undefined<')&&!html.includes('>[object Object]<'));
  for(const [,attrs,body] of html.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/g)){
   anchors++;const target=attrs.match(/\bhref="([^"]*)"/)?.[1];const label=attrs.match(/aria-label="([^"]*)"/)?.[1]||attrs.match(/title="([^"]*)"/)?.[1]||body.replace(/<[^>]+>/g,'').trim();
   assert.ok(target,'anchor has href');assert.ok(target.startsWith('#')||target.startsWith('https://'),'safe link protocol: '+target);assert.ok(label,'anchor has accessible name');
   if(target.startsWith('#'))assert.ok(ROUTES.includes(parse(target).route),'internal route exists: '+target);
  }
  for(const [,attrs,body] of html.matchAll(/<button\b([^>]*)>([\s\S]*?)<\/button>/g))assert.ok(attrs.includes('aria-label')||body.replace(/<[^>]+>/g,'').trim(),'button has accessible name');
  for(const match of html.matchAll(/<form\b[\s\S]*?<\/form>/g)){
   forms++;const form=match[0],labels=[...form.matchAll(/<label\b[\s\S]*?<\/label>/g)],fields=[...form.matchAll(/<(?:input|select|textarea)\b/g)];controls+=fields.length;assert.equal(fields.length,labels.length,'each filter control has a label');
  }
  if(p.query?.feature){const f=leaves.find(f=>f.id===p.query.feature);assert.ok(html.includes(E(f.name[lang])),f.id+' name');for(const c of f.criteria)assert.ok(html.includes(E(c.text[lang])),f.id+' criterion '+lang);}
  renders++;
 }
 if(out){
  const dest=resolve(out);assert.ok(!existsSync(dest),'preview directory already exists');
  mkdirSync(dest,{recursive:true});mkdirSync(join(dest,'ui'));
  for(const name of Object.keys(blobs))copyFileSync(join(stage,name),join(dest,'ui',name));
  writeFileSync(join(dest,'model.json'),bytes);
  writeFileSync(join(dest,'index.html'), `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex,nofollow"><meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'"><title>Modelaka Atlas — local candidate</title><link rel="stylesheet" href="ui/style.css"></head><body style="margin:0"><p role="note" style="padding:.75rem;margin:0;font:14px system-ui">Local candidate · Candidato locale · not published / non pubblicato</p><div id="atlas" class="atlas-root"></div><script type="module" src="main.mjs"></script></body></html>
`);
  writeFileSync(join(dest,'main.mjs'), `import {mount} from './ui/app.mjs';
const root=document.getElementById('atlas');
try{const r=await fetch('./model.json',{cache:'no-store'});if(!r.ok)throw Error('HTTP '+r.status);mount(root,await r.json(),{storageKey:'modelaka-atlas-candidate',appVersion:'0.3.0'});}catch(e){root.textContent='Candidate unavailable / Candidato non disponibile: '+e.message;}
`);
 }
 console.log(JSON.stringify({sharedRevision:pin,sharedBlobs:actual,modelBlob:createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex'),routes:pages.length,renders,anchors,filterForms:forms,filterControls:controls,accessibility:{namedAnchors:true,namedButtons:true,labelledControls:true,visibleFocus:true,responsive:true},preview:out?resolve(out):null},null,2));
}finally{rmSync(stage,{recursive:true,force:true});}
