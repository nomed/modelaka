// Local-only qualification against exact, externally supplied shared Atlas UI files.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync,mkdirSync,copyFileSync,existsSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {pathToFileURL} from 'node:url';
const pin='99fbe0e3b7b26804b9745be8c608ad6e3cf46727';
const blobs={
 'model.mjs':'3843877de4c4ee226e2f4a958bc830b1659f4d66',
 'render.mjs':'696c169009c3c4b644ff95e85089b938b01597f8',
 'progress.mjs':'9cd8af3b9d5878a08569efa197ce97f5ad623a07',
 'i18n.mjs':'94cade5ef6f8f4b6975bae136516d80cd8b01e0e',
 'app.mjs':'239cc51e47cc8c11c0261954b1fc0a3b18ab16c1',
 'style.css':'7e87273a4a7b0c35d4eac0afd3ec36baca0b3b1b'
};
const [dir,out]=process.argv.slice(2);
if(!dir||process.argv.length>4)throw Error('usage: node atlas/qualify.mjs <Two/packages/atlas-ui> [new-local-preview-dir]');
const ui=resolve(dir);
for(const [name,expected] of Object.entries(blobs)){
 const bytes=readFileSync(join(ui,name));const actual=createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
 assert.equal(actual,expected,'shared Atlas UI blob mismatch: '+name);
}
const load=name=>import(pathToFileURL(join(ui,name)).href);
const {validate,journeyProblems,features,capabilities}=await load('model.mjs');
const {render,ROUTES,E}=await load('render.mjs');
const bytes=readFileSync(new URL('./model.json',import.meta.url));
const m=JSON.parse(bytes);
assert.deepEqual(validate(m),[]);assert.deepEqual(journeyProblems(m.journey),[]);
const leaves=features(m);
const pages=[...ROUTES.map(route=>({route})),...leaves.map(f=>({route:'capabilities',query:{feature:f.id}})),...capabilities(m).filter(c=>!c.implicit).map(c=>({route:'capabilities',query:{cap:c.id}})),...m.families.flatMap(f=>['capabilities','evidence'].map(route=>({route,query:{family:f.id}})))];
let renders=0;
for(const lang of ['en','it'])for(const theme of ['light','dark','system'])for(const p of pages){
 const html=render(m,{...p,lang,theme,today:m.source.date,appVersion:'0.3.0'});
 assert.match(html,/<main id="atlas-main"/);assert.match(html,/<h1[ >]/);
 assert.ok(!html.includes('>undefined<')&&!html.includes('>[object Object]<'));
 if(p.query?.feature){const f=leaves.find(f=>f.id===p.query.feature);assert.ok(html.includes(E(f.name[lang])),f.id+' name');for(const c of f.criteria)assert.ok(html.includes(E(c.text[lang])),f.id+' criterion '+lang);}
 renders++;
}
if(out){
 const dest=resolve(out);assert.ok(!existsSync(dest),'preview directory already exists');
 mkdirSync(dest,{recursive:true});mkdirSync(join(dest,'ui'));
 for(const name of Object.keys(blobs))copyFileSync(join(ui,name),join(dest,'ui',name));
 writeFileSync(join(dest,'model.json'),bytes);
 writeFileSync(join(dest,'index.html'),'<!doctype html>\n<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex,nofollow"><meta http-equiv="Content-Security-Policy" content="default-src \'self\'; script-src \'self\'; style-src \'self\' \'unsafe-inline\'; img-src \'self\' data:; connect-src \'self\'"><title>Modelaka Atlas — local candidate</title><link rel="stylesheet" href="ui/style.css"></head><body style="margin:0"><p role="note" style="padding:.75rem;margin:0;font:14px system-ui">Local candidate · Candidato locale · not published / non pubblicato</p><div id="atlas" class="atlas-root"></div><script type="module" src="main.mjs"></script></body></html>\n');
 writeFileSync(join(dest,'main.mjs'),"import {mount} from './ui/app.mjs';\nconst root=document.getElementById('atlas');\ntry{const r=await fetch('./model.json',{cache:'no-store'});if(!r.ok)throw Error('HTTP '+r.status);mount(root,await r.json(),{storageKey:'modelaka-atlas-candidate',appVersion:'0.3.0'});}catch(e){root.textContent='Candidate unavailable / Candidato non disponibile: '+e.message;}\n");
}
console.log(JSON.stringify({sharedRevision:pin,modelBlob:createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex'),routes:pages.length,renders,preview:out?resolve(out):null},null,2));
