import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,readFileSync,writeFileSync,rmSync,existsSync,readdirSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,dirname,relative} from 'node:path';
import {createHash} from 'node:crypto';
import {catalogInfo,inventoryPage} from '../explorer/catalog.mjs';
import {buildExplorer} from '../scripts/build-explorer.mjs';
import {buildSite} from '../scripts/build-site.mjs';
import {defaultQuery,lookup,sampleCandidates} from '../explorer/view.mjs';
const sha='a'.repeat(40);
function fixture(){return {schemaVersion:1,version:'v0.1.0',sourceCommit:sha,agents:{cli:{entries:[{nativeModelId:'model',kind:'exact',canonicalModelId:'vendor/model',status:'active',harnessVersions:['1.0.0-2'],observed:null,verified:{date:'2026-01-01',method:'provider-documentation'},summary:'Summary',useWhen:'Usage',sources:['https://example.com/model']}] }},taskTypes:{testing:'Test code'},modelGuidance:{'vendor/model':{method:'vendor-guidance',reviewedOn:'2026-01-01',sources:['https://example.com/model'],recommendations:[{task:'testing',complexity:'standard',priority:'balanced',reasoningEffort:null,rationale:'Test changes'}]}}};}
test('validates release identity and all data consumed by the UI',()=>{
  const c=fixture();assert.equal(catalogInfo(c).exact,1);
  for(const mutate of [x=>x.sourceCommit=null,x=>x.modelGuidance['vendor/model'].recommendations=null,x=>x.modelGuidance['vendor/model'].recommendations[0].task='absent',x=>x.agents.cli.entries[0].sources=null,x=>x.agents.cli.entries[0].verified=null,x=>x.agents.cli.entries[0].harnessVersions=[null],x=>x.taskTypes={},x=>x.agents.cli.release={coverage:null}]){
    const bad=fixture();mutate(bad);assert.throws(()=>catalogInfo(bad));
  }
});
test('inventory paging clamps bounds and never loses rows',()=>{
  const rows=Array.from({length:53},(_,i)=>i);
  assert.deepEqual([1,2,3].flatMap(p=>inventoryPage(rows,p).rows),rows);
  assert.equal(inventoryPage(rows,99).page,3);assert.equal(inventoryPage(rows,-1).page,1);
  assert.deepEqual(inventoryPage([],1),{page:1,pages:1,start:0,end:0,rows:[]});
});
test('static release bundle preserves verified artifact bytes and refuses overwrite',()=>{
  const dir=mkdtempSync(join(tmpdir(),'modelaka-explorer-'));
  try{
    const apiPath=join(dir,'release.json'),manifestPath=join(dir,'manifest.json'),outDir=join(dir,'site');
    const bytes=Buffer.from(JSON.stringify(fixture()));writeFileSync(apiPath,bytes);
    const manifest={schemaVersion:1,version:'v0.1.0',sourceCommit:sha,artifacts:{'api.json':createHash('sha256').update(bytes).digest('hex')}};
    writeFileSync(manifestPath,JSON.stringify(manifest));
    const result=buildExplorer({apiPath,manifestPath,outDir});assert.equal(result.sourceCommit,sha);
    assert.deepEqual(readFileSync(join(outDir,'api.json')),bytes);assert.equal(existsSync(join(outDir,'scripts/discover.mjs')),true);
    assert.equal(existsSync(join(outDir,'index.html')),true);assert.throws(()=>buildExplorer({apiPath,manifestPath,outDir}));
    writeFileSync(apiPath,Buffer.concat([bytes,Buffer.from('\n')]));
    assert.throws(()=>buildExplorer({apiPath,manifestPath,outDir:join(dir,'bad')}),/digest/);assert.equal(existsSync(join(dir,'bad')),false);
    const preview={...fixture(),version:null,sourceCommit:null};const previewBytes=Buffer.from(JSON.stringify(preview));writeFileSync(apiPath,previewBytes);
    writeFileSync(manifestPath,JSON.stringify({...manifest,version:null,sourceCommit:null,artifacts:{'api.json':createHash('sha256').update(previewBytes).digest('hex')}}));
    assert.throws(()=>buildExplorer({apiPath,manifestPath,outDir:join(dir,'preview')}),/identity/);
  }finally{rmSync(dir,{recursive:true,force:true});}
});
test('viewer matches supported harness version syntax and rejects unsupported evidence claims',()=>{
  for(const v of ['1.2','1.2.3.4','1.0.121-2']){const c=fixture();c.agents.cli.entries[0].harnessVersions=[v];assert.equal(catalogInfo(c).exact,1);}
  for(const mutate of [
    x=>x.agents.cli.entries[0].verified.method='invented',
    x=>x.agents.cli.entries[0].verified.date='2026-02-30',
    x=>x.agents.cli.entries[0].sources=[],
    x=>x.agents.cli.entries[0].sources=['javascript:alert(1)'],
    x=>x.agents.cli.entries[0].canonicalModelId='not-a-canonical-id',
    x=>x.agents.cli.entries.push({...x.agents.cli.entries[0]}),
    x=>x.agents.cli.entries[0].observed={date:'2026-01-01',method:'acp-catalog',source:'https://example.com/other'},
    x=>x.modelGuidance['vendor/model'].method='invented',
    x=>x.modelGuidance['vendor/model'].recommendations[0].reasoningEffort='invented',
    x=>x.version='v01.0.0'
  ]){const c=fixture();mutate(c);assert.throws(()=>catalogInfo(c));}
});
test('mirrored site bundle is the website with its own Explorer page, labelled and filled from the release',async()=>{
  const dir=mkdtempSync(join(tmpdir(),'modelaka-site-'));
  try{
    const apiPath=join(dir,'release.json'),manifestPath=join(dir,'manifest.json'),outDir=join(dir,'site');
    const bytes=Buffer.from(JSON.stringify(fixture()));writeFileSync(apiPath,bytes);
    writeFileSync(manifestPath,JSON.stringify({schemaVersion:1,version:'v0.1.0',sourceCommit:sha,artifacts:{'api.json':createHash('sha256').update(bytes).digest('hex')}}));
    await assert.rejects(buildSite({apiPath,manifestPath,outDir,baseUrl:'http://bad/'}),/Base URL/);assert.equal(existsSync(outDir),false);
    const result=await buildSite({apiPath,manifestPath,outDir,baseUrl:'https://nomed.github.io/modelaka/'});assert.equal(result.sourceCommit,sha);
    assert.deepEqual(readFileSync(join(outDir,'api.json')),bytes);
    for(const f of ['explorer/index.html','explorer/app.mjs','explorer/sample.mjs','explorer/strings.mjs','explorer/view.mjs','it/explorer/index.html','scripts/discover.mjs','scripts/guidance.mjs','knowledge/quality.mjs','manifest.json','style.css','favicon.svg','it/index.html'])assert.equal(existsSync(join(outDir,f)),true,f);
    const home=readFileSync(join(outDir,'index.html'),'utf8');assert.doesNotMatch(home,/http-equiv="refresh"/);assert.match(home,/href="explorer\/index.html"/);
    const pages=(function walk(d){return readdirSync(d,{withFileTypes:true}).flatMap(x=>x.isDirectory()?walk(join(d,x.name)):x.name.endsWith('.html')?[join(d,x.name)]:[]);})(outDir);
    assert.equal(pages.length,32); // 16 website pages and 16 Product Book pages
    for(const [lang,file] of [['en','explorer/index.html'],['it','it/explorer/index.html']]){
      const html=readFileSync(join(outDir,file),'utf8');
      assert.match(html,new RegExp('^<!doctype html>\\n<html lang="'+lang+'"'));assert.doesNotMatch(html,/http-equiv="refresh"/);
      for(const part of ['class="shell masthead"','id="product-nav"','class="languages"','class="shell footer"','id="task-results"','id="knowledge-quality"'])assert.ok(html.includes(part),part);
    }
    assert.ok(home.includes(sampleCandidates('en',lookup(fixture(),defaultQuery(fixture(),'testing'))))&&home.includes('data-version="v0.1.0"')&&home.includes('It contains 1 exact verified mapping.'));
    for(const page of pages){
      const html=readFileSync(page,'utf8');assert.deepEqual([...new Set(html.match(/v\d+\.\d+\.\d+/g))],['v0.1.0'],relative(outDir,page));assert.ok(!html.includes('https://nomed.github.io/modelaka/explorer/index.html'));
      for(const [,,ref] of html.matchAll(/(?:href|src)=(["'])([^"']+)\1/g)){
        if(/^(https?:|mailto:|#)/.test(ref))continue;
        assert.doesNotMatch(ref,/^\//,'root-absolute link breaks under a subpath');
        assert.equal(existsSync(join(dirname(page),ref.split(/[?#]/)[0])),true,relative(outDir,page)+' -> '+ref);
      }
    }
    await assert.rejects(buildSite({apiPath,manifestPath,outDir}));
  }finally{rmSync(dir,{recursive:true,force:true});}
});
