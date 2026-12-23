import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,readFile,rm,stat} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,dirname,resolve} from 'node:path';
import {content,external} from '../website/content.mjs';
import {build,routePath,render} from '../website/build.mjs';
import {selectionExample,projectExample,italianRationale,sourceBlob,releaseSource,projection} from '../website/example.mjs';
import {runInNewContext} from 'node:vm';
test('all seven stable routes have equivalent complete EN and IT content',()=>{
 const routes=['','model-identity','model-intelligence','agent-coverage','evidence','integration','open-source'];
 for(const lang of ['en','it']){
  assert.deepEqual(content[lang].pages.map(p=>p.route),routes);
  assert.deepEqual(Object.keys(content[lang].ui),Object.keys(content.en.ui));
  for(const [i,p] of content[lang].pages.entries()){
   const en=content.en.pages[i];
   for(const key of ['name','eyebrow','title','intro','note'])assert.ok(p[key]?.trim());
   assert.equal(p.sections.length,en.sections.length);assert.equal(p.links.length,en.links.length);
   assert.deepEqual(p.links.map(x=>x[1]),en.links.map(x=>x[1]));assert.equal(p.action[0],en.action[0]);
   assert.equal(Boolean(p.flow),Boolean(en.flow));assert.equal(Boolean(p.example),Boolean(en.example));
   for(const [label,body] of p.sections)assert.ok(label.trim()&&body.trim());
   for(const [label,target] of [...p.links,[p.action[1],p.action[0]]]){assert.ok(label.trim());assert.ok(target.startsWith('@')?external[target.slice(1)]:routes.includes(target));}
   if(p.flow)assert.equal(p.flow.steps.length,en.flow.steps.length);
  }
 }
});
test('static build emits 14 pages with valid local links and locale counterparts',async()=>{
 const temp=await mkdtemp(join(tmpdir(),'modelaka-site-'));
 try{
  const out=await build(join(temp,'site'));
  for(const lang of ['en','it'])for(const page of content[lang].pages){
   const path=join(out,routePath(lang,page.route)), html=await readFile(path,'utf8');
   assert.equal(html,render(lang,page));assert.ok(html.includes('<html lang="'+lang+'"'));
   assert.equal((html.match(/<h1>/g)||[]).length,1);assert.equal((html.match(/aria-current="page"/g)||[]).length,1);
   assert.ok(html.includes('v0.2.0'));assert.ok(html.includes('href="#main"'));
   for(const [,url] of html.matchAll(/(?:href|src)="([^"]+)"/g)){
    if(url.startsWith('https://')||url.startsWith('#'))continue;
    const dest=resolve(dirname(path),url);assert.ok(dest.startsWith(out+'/'));assert.ok((await stat(dest)).isFile());
   }
   const other=lang==='en'?'it':'en';assert.ok(html.includes('hreflang="'+other+'"'));
  }
  await assert.rejects(build(out),/already exists/);
 }finally{await rm(temp,{recursive:true,force:true});}
});

test('website example uses all pinned, unranked candidates, with explicit no-binding state',()=>{
 assert.deepEqual(selectionExample.candidates.map(c=>c.canonicalModelId),['google/gemini-4-hydrogen','openai/gpt-6.2-sol']);
 assert.equal(selectionExample.ranked,false);assert.equal(selectionExample.entitlementChecked,false);
 for(const c of selectionExample.candidates){assert.equal(c.verifiedBindings.length,0);assert.ok(italianRationale[c.canonicalModelId]);assert.ok(c.evidence.sources.length);}
 assert.throws(()=>projectExample(Buffer.from('{}')),/source changed/);
 for(const lang of ['en','it'])for(const page of content[lang].pages.filter(p=>p.route===''||p.route==='model-intelligence')){
  const html=render(lang,page);for(const candidate of selectionExample.candidates)assert.ok(html.includes(candidate.canonicalModelId));assert.ok(html.includes('id="sample-title"'));
 }
});
test('locale preference only redirects neutral root; explicit links and history win',async()=>{
 const code=await readFile(new URL('../website/locale.js',import.meta.url),'utf8');
 function simulate({path='/',saved='it',lang='en',home=true,type='navigate',protocol='https:',browser='it-IT',blocked=false}={}){
  let redirect=null,persisted=null;
  runInNewContext(code,{document:{documentElement:{lang,dataset:{home:String(home),itHome:'it/index.html'}},getElementById:()=>null},localStorage:{getItem(){if(blocked)throw Error();return saved},setItem(_,v){if(blocked)throw Error();persisted=v}},performance:{getEntriesByType:()=>[{type}]},location:{pathname:path,protocol,replace(v){redirect=v}},navigator:{language:browser}});
  return {redirect,persisted};
 }
 assert.equal(simulate().redirect,'it/index.html');
 assert.equal(simulate({path:'/portal/modelaka/'}).redirect,'it/index.html');
 assert.deepEqual(simulate({path:'/index.html'}),{redirect:null,persisted:'en'});
 assert.deepEqual(simulate({path:'/model-identity/index.html',home:false}),{redirect:null,persisted:'en'});
 assert.deepEqual(simulate({path:'/it/index.html',lang:'it',home:false,saved:'en'}),{redirect:null,persisted:'it'});
 assert.equal(simulate({type:'back_forward'}).redirect,null);
 assert.equal(simulate({protocol:'file:'}).redirect,null);
 assert.equal(simulate({saved:null,browser:'it-IT',blocked:true}).redirect,'it/index.html');
 assert.equal(simulate({saved:'en'}).redirect,null);
});
test('mobile menu progressively enhances, restores desktop navigation and exposes expanded state',async()=>{
 const code=await readFile(new URL('../website/locale.js',import.meta.url),'utf8');
 const nav={hidden:false};let click,change,expanded;
 const toggle={hidden:true,addEventListener(_,fn){click=fn},setAttribute(_,v){expanded=v}};
 const media={matches:true,addEventListener(_,fn){change=fn}};
 runInNewContext(code,{document:{documentElement:{lang:'en',dataset:{home:'false'}},getElementById(id){return id==='menu-toggle'?toggle:nav}},localStorage:{getItem:()=>null,setItem(){}},performance:{getEntriesByType:()=>[]},location:{pathname:'/index.html',protocol:'https:'},navigator:{language:'en'},matchMedia:()=>media});
 assert.equal(toggle.hidden,false);assert.equal(nav.hidden,true);assert.equal(expanded,'false');
 click();assert.equal(nav.hidden,false);assert.equal(expanded,'true');
 media.matches=false;change();assert.equal(toggle.hidden,true);assert.equal(nav.hidden,false);
});

test('generated historical example is reproducible from the pinned source when present, without blocking later catalog releases',async()=>{
 const bytes=await readFile(new URL('../api.json',import.meta.url));
 assert.deepEqual(projection.source,releaseSource);
 if(sourceBlob(bytes)===releaseSource.blob)assert.deepEqual(projectExample(bytes),selectionExample);
 // A newer catalog must not change the website's historical projection implicitly.
 else assert.throws(()=>projectExample(bytes),/source changed/);
});
test('mobile menu visibility does not depend on CSS :has() support',async()=>{
 const css=await readFile(new URL('../website/style.css',import.meta.url),'utf8'),js=await readFile(new URL('../website/locale.js',import.meta.url),'utf8');
 assert.ok(!css.includes(':has('));assert.ok(css.includes('.menu-control.active{'));assert.ok(js.includes("classList.toggle('active'"));
});
