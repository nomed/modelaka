import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,readFile,rm,stat} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,dirname,resolve,sep} from 'node:path';
import {build,routePath} from '../website/build.mjs';
import {ids,editions,bookPath,parseBook,renderBody,sourceLink} from '../book/render.mjs';
test('Book preserves all seven bilingual chapters and substantive blocks',()=>{
 for(const lang of ['en','it']){
  assert.deepEqual(editions[lang].chapters.map(c=>c.id),ids);
  for(const c of editions[lang].chapters){
   const rendered=renderBody(c.body,lang,bookPath(lang,c.id));
   assert.ok(rendered.length>200);assert.ok(rendered.includes('<p>'));
   assert.equal((rendered.match(/<pre>/g)||[]).length,(c.body.match(/^```sh$/gm)||[]).length);
   assert.equal((rendered.match(/<table>/g)||[]).length,(c.body.match(/^\| ---/gm)||[]).length);
  }
 }
 assert.throws(()=>parseBook('invalid'),/chapters/);
 assert.throws(()=>sourceLink('javascript:alert(1)','en','book/index.html'),/Unsupported/);
});
test('combined site builds 30 pages with book links, locale counterparts and chapter anchors',async()=>{
 const temp=await mkdtemp(join(tmpdir(),'modelaka-book-'));
 try{
  const out=await build(join(temp,'site'));
  for(const lang of ['en','it']){
   for(const id of ['',...ids]){
    const path=join(out,bookPath(lang,id)),html=await readFile(path,'utf8');
    assert.ok(html.includes('<html lang="'+lang+'"'));assert.equal((html.match(/<h1(?: | >|>)/g)||[]).length,1);
    assert.equal((html.match(/aria-current="page"/g)||[]).length,1);
    if(id)assert.ok(html.includes('id="'+id+'"'));
    const other=lang==='en'?'it':'en',alt=html.match(new RegExp('<link rel="alternate" hreflang="'+other+'" href="([^"]+)">'));
    assert.equal(resolve(dirname(path),alt[1]),join(out,bookPath(other,id)));
    for(const [,url] of html.matchAll(/href="([^"]+)"/g)){
     if(url.startsWith('https://'))continue;
     if(url.startsWith('#')){assert.ok(html.includes('id="'+url.slice(1)+'"'));continue;}
     const [local,fragment]=url.split('#'),dest=resolve(dirname(path),local);assert.ok(dest.startsWith(out+sep));assert.ok((await stat(dest)).isFile());
     if(fragment)assert.ok((await readFile(dest,'utf8')).includes('id="'+fragment+'"'));
    }
   }
   const home=join(out,routePath(lang,'')),html=await readFile(home,'utf8');
   assert.ok([...html.matchAll(/href="([^"]+)"/g)].some(([,url])=>!url.startsWith('https://')&&resolve(dirname(home),url)===join(out,bookPath(lang))));
  }
  const pub=await build(join(temp,'pub'),{baseUrl:'https://example.org/modelaka/'});const html=await readFile(join(pub,bookPath('it','identity')),'utf8');
  assert.ok(html.includes('rel="canonical" href="https://example.org/modelaka/it/book/identity/"'));
 }finally{await rm(temp,{recursive:true,force:true});}
});
