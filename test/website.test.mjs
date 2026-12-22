import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,readFile,rm,stat} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,dirname,resolve} from 'node:path';
import {content,external} from '../website/content.mjs';
import {build,routePath,render} from '../website/build.mjs';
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
