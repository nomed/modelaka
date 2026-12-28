import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,readFile,rm,stat} from 'node:fs/promises';
import {readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,dirname,resolve,sep} from 'node:path';
import {content,externalLinks,releaseTokens} from '../website/content.mjs';
import {build,fill,routePath,render,previewCatalog} from '../website/build.mjs';
import {strings,taskLabel,valueLabel} from '../explorer/strings.mjs';
import {complexities,priorities,explorerMarkup,queryFrom,queryString,sampleCandidates,defaultQuery,lookup} from '../explorer/view.mjs';
import {explorerFiles} from '../scripts/build-explorer.mjs';
import {runInNewContext} from 'node:vm';
const external=externalLinks({version:null,sourceCommit:null}),catalog=previewCatalog();
test('all eight stable routes have equivalent complete EN and IT content',()=>{
 const routes=['','explorer','model-identity','model-intelligence','agent-coverage','evidence','integration','open-source'];
 for(const lang of ['en','it']){
  assert.deepEqual(content[lang].pages.map(p=>p.route),routes);
  assert.deepEqual(Object.keys(content[lang].ui),Object.keys(content.en.ui));
  for(const [i,p] of content[lang].pages.entries()){
   const en=content.en.pages[i];
   for(const key of ['name','eyebrow','title','intro','note'])assert.ok(p[key]?.trim());
   assert.equal(p.sections.length,en.sections.length);assert.equal(p.links.length,en.links.length);
   assert.deepEqual(p.links.map(x=>x[1]),en.links.map(x=>x[1]));assert.equal(p.action?.[0],en.action?.[0]);assert.ok(p.action||p.route==='explorer');
   assert.equal(Boolean(p.flow),Boolean(en.flow));assert.equal(Boolean(p.example),Boolean(en.example));
   for(const [label,body] of p.sections)assert.ok(label.trim()&&body.trim());
   for(const [label,target] of [...p.links,...(p.action?[[p.action[1],p.action[0]]]:[])]){assert.ok(label.trim());assert.ok(target.startsWith('@')?external[target.slice(1)]:routes.includes(target));}
   if(p.flow)assert.equal(p.flow.steps.length,en.flow.steps.length);
  }
 }
});
test('development preview emits 16 pages with valid local links, anchors and locale counterparts',async()=>{
 const temp=await mkdtemp(join(tmpdir(),'modelaka-site-'));
 try{
  const out=await build(join(temp,'site'));
  for(const lang of ['en','it'])for(const page of content[lang].pages){
   const path=join(out,routePath(lang,page.route)), html=await readFile(path,'utf8');
   assert.ok(html.startsWith('<!doctype html>\n<html lang="'+lang+'"'));
   assert.equal((html.match(/<h1>/g)||[]).length,1);assert.equal((html.match(/aria-current="page"/g)||[]).length,1);
   assert.ok(html.includes('href="'+external.release+'"'));
   assert.ok(html.includes(lang==='en'?'Development preview':'Anteprima di sviluppo'));assert.doesNotMatch(html,/v\d+\.\d+\.\d+/,'a preview never shows a release number');assert.doesNotMatch(html,/\{\w+\}/,'unfilled token');
   assert.ok(!/(deployment pending|pubblicazione in preparazione|when it is available|sarà disponibile)/.test(html));
   const ids=new Set([...html.matchAll(/\sid="([^"]+)"/g)].map(m=>m[1]));
   for(const [,url] of html.matchAll(/(?:href|src)="([^"]+)"/g)){
    if(url.startsWith('https://'))continue;
    if(url.startsWith('#')){assert.ok(ids.has(url.slice(1)),'missing anchor '+url);continue;}
    const dest=resolve(dirname(path),url.split(/[?#]/)[0]);assert.ok(dest.startsWith(out+sep));assert.ok((await stat(dest)).isFile(),url);
   }
   assert.ok(ids.has('main'));
   const itHome=html.match(/data-it-home="([^"]+)"/)[1];assert.equal(resolve(dirname(path),itHome),join(out,routePath('it','')));
   for(const alt of ['en','it','x-default']){
    const m=html.match(new RegExp('<link rel="alternate" hreflang="'+alt+'" href="([^"]+)">'));assert.ok(m,alt);
    assert.equal(resolve(dirname(path),m[1]),join(out,routePath(alt==='it'?'it':'en',page.route)));
   }
   assert.ok(html.includes('<link rel="icon" type="image/svg+xml" href="'));
   assert.ok(!html.includes('rel="canonical"'));
  }
  for(const file of [...explorerFiles,'api.json','brand/modelaka-light.svg','brand/modelaka-dark.svg'])assert.ok((await stat(join(out,file))).isFile(),file);
  for(const source of JSON.stringify(catalog).match(/docs\/evidence\/[^"]+/g)??[])assert.ok((await stat(join(out,source))).isFile(),source);
  await assert.rejects(build(join(temp,'release'),{catalog:{...catalog,agents:{},version:'v9.9.9',sourceCommit:'a'.repeat(40)}}),/only by scripts\/build-site/);
  await assert.rejects(build(out),/already exists/);
  const pub=await build(join(temp,'pub'),{baseUrl:'https://example.org/m/'}), html=await readFile(join(pub,'it/evidence/index.html'),'utf8');
  assert.ok(html.includes('<link rel="canonical" href="https://example.org/m/it/evidence/">'));
  assert.ok(html.includes('<link rel="alternate" hreflang="x-default" href="https://example.org/m/evidence/">'));
  await assert.rejects(build(join(temp,'bad'),{baseUrl:'http://example.org/m'}),/Base URL/);
 }finally{await rm(temp,{recursive:true,force:true});}
});

test('live sample is exactly what discovery returns, with working controls and an Explorer link',()=>{
 const result=lookup(catalog,defaultQuery(catalog,'testing'));assert.equal(result.match,'exact');assert.ok(result.candidates.length);
 for(const lang of ['en','it'])for(const page of content[lang].pages){
  const html=render(lang,page),has=page.route===''||page.route==='model-intelligence';
  assert.equal(html.includes('id="sample-title"'),has);if(!has)continue;
  assert.ok(html.includes('<div id="sample-results" class="candidates">'+sampleCandidates(lang,result)+'</div>'));
  assert.deepEqual([...html.matchAll(/<article class="candidate"><h3>([^<]+)/g)].map(m=>m[1]),result.candidates.map(c=>c.canonicalModelId));
  assert.equal(html.includes('<p lang="en">'),lang==='it','catalog rationales are marked as English on Italian pages');
  assert.match(html,/<fieldset id="sample-controls" data-version="" disabled>/);
  assert.equal((html.match(/<option [^>]*selected/g)||[]).length,3);
  const link=html.match(/id="sample-open" href="([^"]+)"/)[1].replaceAll('&amp;','&');
  assert.ok(link.endsWith('explorer/index.html?task=testing&complexity=all&priority=all'));
 }
});
test('sample view covers empty results, verified bindings and unsafe text',()=>{
 for(const lang of ['en','it'])assert.ok(sampleCandidates(lang,{candidates:[],match:'none',query:{task:'all',complexity:'all',priority:'all'}}).includes(strings[lang].noGuidance));
 const html=sampleCandidates('en',{candidates:[{canonicalModelId:'v/<m>',evidence:{method:'vendor-guidance',reviewedOn:'2026-01-02',sources:['https://example.com/a?b=1&c=2']},recommendations:[{task:'testing',complexity:'standard',priority:'balanced',rationale:'<b>',reasoningEffort:'high'}],verifiedBindings:[{harness:'cli',harnessVersion:'1.0.0-2',nativeModelId:'m'}]}]});
 assert.ok(html.includes('v/&lt;m&gt;')&&html.includes('&lt;b&gt;')&&!html.includes('<b>'));
 assert.ok(html.includes('cli · 1.0.0-2 (prerelease) · m')&&html.includes('b=1&amp;c=2'));
});
test('Explorer query parameters are honoured only when the catalog knows them',()=>{
 assert.deepEqual(queryFrom(queryString({task:'debugging',complexity:'complex',priority:'quality'}),catalog),{task:'debugging',complexity:'complex',priority:'quality'});
 assert.deepEqual(queryFrom('?task=constructor&complexity=huge&priority=',catalog),{});assert.deepEqual(queryFrom('',catalog),{});
});
test('Explorer page is localized, carries the site chrome and has every element its script uses',async()=>{
 const app=await readFile(new URL('../explorer/app.mjs',import.meta.url),'utf8'),used=new Set([...app.matchAll(/\$\('([a-z-]+)'\)/g)].map(m=>m[1]));used.delete('explorer');
 assert.ok(used.size>20);
 for(const lang of ['en','it']){
  const html=render(lang,content[lang].pages.find(p=>p.route==='explorer'));
  assert.ok(html.includes(explorerMarkup(lang))&&html.includes('class="shell masthead"')&&html.includes('id="product-nav"')&&html.includes('class="shell footer"'));
  for(const id of used)assert.equal(html.split(' id="'+id+'"').length,2,id);
 }
 assert.ok(!explorerMarkup('it').includes(strings.en.findTitle));
});
test('EN and IT Explorer dictionaries match and label every task, value and method in the catalog',()=>{
 assert.deepEqual(Object.keys(strings.it),Object.keys(strings.en));
 for(const [key,value] of Object.entries(strings.en))assert.equal(typeof strings.it[key],typeof value,key);
 for(const task of Object.keys(catalog.taskTypes))assert.ok(strings.it.tasks[task],task);
 for(const value of [...complexities,...priorities])assert.ok(strings.it.values[value],value);
 assert.equal(taskLabel(strings.it,'new-task'),'new task');assert.equal(valueLabel(strings.it,'constructor'),'constructor');
});
test('release wording follows the catalog, including the number of exact mappings',()=>{
 for(const lang of ['en','it']){
  const of=exact=>releaseTokens[lang]({version:'v9.8.7',agents:1,entries:2,exact}),texts=[0,1,2].map(n=>of(n).exact);
  assert.equal(new Set(texts).size,3);assert.doesNotMatch(texts[0],/\d/);assert.match(texts[2],/2/);assert.equal(of(0).tag,'v9.8.7');
 }
 assert.throws(()=>fill('{nope}',{}),/Unknown content token/);assert.throws(()=>fill('{constructor}',{}),/Unknown content token/);
 assert.doesNotMatch(JSON.stringify(content),/v\d+\.\d+\.\d+/,'content names no release');
 assert.equal(externalLinks({version:'v9.8.7',sourceCommit:'b'.repeat(40)}).api,'https://github.com/nomed/modelaka/releases/download/v9.8.7/api.json');
});
test('neutral-root redirect only; explicit links and history win; query and hash kept',async()=>{
 const code=await readFile(new URL('../website/head.js',import.meta.url),'utf8');
 function simulate({path='/',saved='it',lang='en',home=true,type='navigate',protocol='https:',browser='it-IT',blocked=false,search='',hash=''}={}){
  let redirect=null;const classes=new Set();
  runInNewContext(code,{document:{documentElement:{lang,dataset:{home:String(home),itHome:'it/index.html'},classList:{add:c=>classes.add(c)}},getElementById:()=>null,addEventListener(){}},matchMedia:()=>({addEventListener(){}}),localStorage:{getItem(){if(blocked)throw Error();return saved}},performance:{getEntriesByType:()=>[{type}]},location:{pathname:path,protocol,search,hash,replace(v){redirect=v}},navigator:{language:browser}});
  assert.ok(classes.has('js'));return redirect;
 }
 assert.equal(simulate(),'it/index.html');
 assert.equal(simulate({path:'/portal/modelaka/'}),'it/index.html');
 assert.equal(simulate({search:'?utm=x',hash:'#sample-title'}),'it/index.html?utm=x#sample-title');
 assert.equal(simulate({path:'/index.html'}),null);
 assert.equal(simulate({path:'/model-identity/',home:false}),null);
 assert.equal(simulate({type:'back_forward'}),null);
 assert.equal(simulate({protocol:'file:'}),null);
 assert.equal(simulate({saved:null,browser:'it-IT',blocked:true}),'it/index.html');
 assert.equal(simulate({saved:null,browser:'en-US'}),null);
 assert.equal(simulate({saved:'en'}),null);
});
function runHead({width=375,blocked=false}={}){
 const listeners={},code=readFileSync(new URL('../website/head.js',import.meta.url),'utf8');let stored=null;
 const el=(match,extra={})=>({closest:sel=>sel===match?extra.self:null,...extra});
 const nav={classes:new Set(),classList:{toggle:(c,on)=>on?nav.classes.add(c):nav.classes.delete(c),contains:c=>nav.classes.has(c)}};
 const toggle={attrs:{},focused:false,setAttribute(k,v){this.attrs[k]=v},focus(){this.focused=true}};
 const media={matches:width<=680,addEventListener(_,fn){media.change=fn}};
 runInNewContext(code,{document:{documentElement:{dataset:{home:'false'},classList:{add(){}}},getElementById:id=>id==='menu-toggle'?toggle:id==='product-nav'?nav:null,addEventListener(t,fn){listeners[t]=fn}},
  localStorage:{getItem:()=>null,setItem(_,v){if(blocked)throw Error();stored=v}},performance:{getEntriesByType:()=>[{type:'navigate'}]},location:{pathname:'/x/',protocol:'https:',search:'?task=testing',hash:'#x'},navigator:{language:'en-US'},matchMedia:()=>media});
 const switcher={dataset:{locale:'it'}};switcher.closest=sel=>sel==='a[data-locale]'?switcher:null;
 const button={closest:sel=>sel==='#menu-toggle'?toggle:null},other={closest:()=>null};
 return {nav,toggle,media,listeners,switcher,button,other,open:()=>nav.classes.has('open'),get stored(){return stored}};
}
test('language preference is saved only by the switcher (click or middle-click), never by visiting a page',()=>{
 let r=runHead();assert.equal(r.stored,null);r.listeners.click({target:r.other});assert.equal(r.stored,null);
 r.listeners.click({target:r.switcher});assert.equal(r.stored,'it');assert.deepEqual([r.switcher.search,r.switcher.hash],['?task=testing','#x']);
 r=runHead();r.listeners.auxclick({target:r.switcher,button:2});assert.equal(r.stored,null);r.listeners.auxclick({target:r.switcher,button:1});assert.equal(r.stored,'it');
 r=runHead({blocked:true});assert.doesNotThrow(()=>r.listeners.click({target:r.switcher}));
});
test('mobile menu handlers live with the js class: open, Escape returns focus, resize resets',()=>{
 const r=runHead();
 assert.equal(r.open(),false);r.listeners.click({target:r.button});assert.equal(r.open(),true);assert.equal(r.toggle.attrs['aria-expanded'],'true');
 r.listeners.keydown({key:'Escape'});assert.equal(r.open(),false);assert.equal(r.toggle.attrs['aria-expanded'],'false');assert.ok(r.toggle.focused);
 r.listeners.click({target:r.button});r.media.change();assert.equal(r.open(),false);
 const page=render('en',content.en.pages.find(p=>p.route==='evidence'));assert.ok(!/<script[^>]+src=/.test(page),'page behaviour must not depend on a separate script asset');
 const inline=page.slice(page.indexOf('<script>')+8,page.indexOf('</script>'));assert.ok(inline.includes('auxclick')&&!inline.includes('<!--'),'inline head script must be complete');
});
test('mobile menu is collapsed by CSS from first paint, without :has() and only with JS',async()=>{
 const css=await readFile(new URL('../website/style.css',import.meta.url),'utf8'),explorerCss=await readFile(new URL('../explorer/style.css',import.meta.url),'utf8');
 assert.ok(!css.includes(':has(')&&!explorerCss.includes(':has('));
 for(const [,name] of explorerCss.matchAll(/var\((--[a-z]+)\)/g))assert.ok(css.includes(name+':'),name);
 assert.ok(css.includes('.js .menu-control{'));assert.ok(css.includes('.js .navigation:not(.open){display:none}'));
 const html=render('en',content.en.pages[1]);assert.ok(html.indexOf('classList.add(\'js\')')<html.indexOf('<body>'));
});
