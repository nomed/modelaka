import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,readFile,rm,stat} from 'node:fs/promises';
import {readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,dirname,resolve,sep} from 'node:path';
import {content,external} from '../website/content.mjs';
import {build,routePath,render} from '../website/build.mjs';
import {selectionExample,projectExample,italianRationale,releaseSource,projection,pinnedSource,reproduces} from '../website/example.mjs';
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
test('static build emits 14 pages with valid local links, anchors and locale counterparts',async()=>{
 const temp=await mkdtemp(join(tmpdir(),'modelaka-site-'));
 try{
  const out=await build(join(temp,'site'));
  for(const lang of ['en','it'])for(const page of content[lang].pages){
   const path=join(out,routePath(lang,page.route)), html=await readFile(path,'utf8');
   assert.ok(html.startsWith('<!doctype html>\n<html lang="'+lang+'"'));
   assert.equal((html.match(/<h1>/g)||[]).length,1);assert.equal((html.match(/aria-current="page"/g)||[]).length,1);
   assert.ok(html.includes('href="'+external.release+'"'));
   assert.ok(html.includes('href="'+external.explorerLive+'"'),'every page links the live Explorer');
   assert.ok(!/(deployment pending|pubblicazione in preparazione|when it is available|sarà disponibile)/.test(html));
   const ids=new Set([...html.matchAll(/\sid="([^"]+)"/g)].map(m=>m[1]));
   for(const [,url] of html.matchAll(/(?:href|src)="([^"]+)"/g)){
    if(url.startsWith('https://'))continue;
    if(url.startsWith('#')){assert.ok(ids.has(url.slice(1)),'missing anchor '+url);continue;}
    const dest=resolve(dirname(path),url);assert.ok(dest.startsWith(out+sep));assert.ok((await stat(dest)).isFile(),url);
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
  await assert.rejects(build(out),/already exists/);
  const pub=await build(join(temp,'pub'),{baseUrl:'https://example.org/m/'}), html=await readFile(join(pub,'it/evidence/index.html'),'utf8');
  assert.ok(html.includes('<link rel="canonical" href="https://example.org/m/it/evidence/">'));
  assert.ok(html.includes('<link rel="alternate" hreflang="x-default" href="https://example.org/m/evidence/">'));
  await assert.rejects(build(join(temp,'bad'),{baseUrl:'http://example.org/m'}),/Base URL/);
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
  localStorage:{getItem:()=>null,setItem(_,v){if(blocked)throw Error();stored=v}},performance:{getEntriesByType:()=>[{type:'navigate'}]},location:{pathname:'/x/',protocol:'https:'},navigator:{language:'en-US'},matchMedia:()=>media});
 const switcher={dataset:{locale:'it'}};switcher.closest=sel=>sel==='a[data-locale]'?switcher:null;
 const button={closest:sel=>sel==='#menu-toggle'?toggle:null},other={closest:()=>null};
 return {nav,toggle,media,listeners,switcher,button,other,open:()=>nav.classes.has('open'),get stored(){return stored}};
}
test('language preference is saved only by the switcher (click or middle-click), never by visiting a page',()=>{
 let r=runHead();assert.equal(r.stored,null);r.listeners.click({target:r.other});assert.equal(r.stored,null);
 r.listeners.click({target:r.switcher});assert.equal(r.stored,'it');
 r=runHead();r.listeners.auxclick({target:r.switcher,button:2});assert.equal(r.stored,null);r.listeners.auxclick({target:r.switcher,button:1});assert.equal(r.stored,'it');
 r=runHead({blocked:true});assert.doesNotThrow(()=>r.listeners.click({target:r.switcher}));
});
test('mobile menu handlers live with the js class: open, Escape returns focus, resize resets',()=>{
 const r=runHead();
 assert.equal(r.open(),false);r.listeners.click({target:r.button});assert.equal(r.open(),true);assert.equal(r.toggle.attrs['aria-expanded'],'true');
 r.listeners.keydown({key:'Escape'});assert.equal(r.open(),false);assert.equal(r.toggle.attrs['aria-expanded'],'false');assert.ok(r.toggle.focused);
 r.listeners.click({target:r.button});r.media.change();assert.equal(r.open(),false);
 const page=render('en',content.en.pages[0]);assert.ok(!/<script[^>]+src=/.test(page),'page behaviour must not depend on a separate script asset');
 const inline=page.slice(page.indexOf('<script>')+8,page.indexOf('</script>'));assert.ok(inline.includes('auxclick')&&!inline.includes('<!--'),'inline head script must be complete');
});

test('historical example is guarded by the pinned source blob and still reproduces with the live discovery code',async t=>{
 assert.deepEqual(projection.source,releaseSource);
 assert.throws(()=>projectExample(Buffer.from('{}')),/source changed/);
 const attrs=await readFile(new URL('../.gitattributes',import.meta.url),'utf8');assert.match(attrs,/^api\.json -text$/m);
 const bytes=pinnedSource();
 if(!bytes){assert.ok(!process.env.CI,'CI must check out full history so the pinned blob is available');return t.skip('pinned source blob not available in this checkout');}
 assert.ok(reproduces(bytes),'stored projection no longer matches scripts/discover.mjs; run node website/example.mjs --check');
});
test('mobile menu is collapsed by CSS from first paint, without :has() and only with JS',async()=>{
 const css=await readFile(new URL('../website/style.css',import.meta.url),'utf8');
 assert.ok(!css.includes(':has('));assert.ok(css.includes('.js .menu-control{'));assert.ok(css.includes('.js .navigation:not(.open){display:none}'));
 const html=render('en',content.en.pages[1]);assert.ok(html.indexOf('classList.add(\'js\')')<html.indexOf('<body>'));
});

test('live Explorer link is the pinned GitHub Pages path',()=>{
 assert.equal(external.explorerLive,'https://nomed.github.io/modelaka/explorer/');
});
