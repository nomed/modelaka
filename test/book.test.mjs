import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,readFile,rm,stat} from 'node:fs/promises';
import {existsSync,readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,dirname,resolve,sep} from 'node:path';
import {build,routePath,previewCatalog} from '../website/build.mjs';
import {ids,editions,bookPath,parseBook,renderBody,renderBook,sourceLink} from '../book/render.mjs';
test('Book preserves all seven bilingual chapters and substantive blocks',()=>{
 for(const lang of ['en','it']){
  assert.deepEqual(editions[lang].chapters.map(c=>c.id),ids);
  for(const c of editions[lang].chapters){
   const rendered=renderBody(c.body,lang,bookPath(lang,c.id));
   assert.ok(rendered.length>200);assert.ok(rendered.includes('<p>'));
   assert.equal((rendered.match(/<pre /g)||[]).length,(c.body.match(/^```sh$/gm)||[]).length);
   assert.equal((rendered.match(/<table>/g)||[]).length,(c.body.match(/^\| ---/gm)||[]).length);
  }
 }
 assert.throws(()=>parseBook('invalid'),/chapters/);
 assert.throws(()=>sourceLink('javascript:alert(1)','en','book/index.html'),/Unsupported/);
});
test('combined site includes 16 Book pages with book links, locale counterparts and chapter anchors',async()=>{
 const temp=await mkdtemp(join(tmpdir(),'modelaka-book-'));
 try{
  const out=await build(join(temp,'site'));
  for(const lang of ['en','it']){
   for(const id of ['',...ids]){
    const path=join(out,bookPath(lang,id)),html=await readFile(path,'utf8');
    assert.ok(html.includes('<html lang="'+lang+'"'));assert.equal((html.match(/<h1(?: | >|>)/g)||[]).length,1);
    assert.equal((html.match(/aria-current="page"/g)||[]).length,1);
    if(id)assert.ok(html.includes('id="'+id+'"'));
    assert.ok(html.includes(lang==='en'?'Development preview':'Anteprima di sviluppo'));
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
test('Book text names no release; label and source links follow the catalog',()=>{
 const sourceCommit='a'.repeat(40),{agents}=previewCatalog(),catalog={...previewCatalog(),version:'v9.8.7',sourceCommit,agents:Object.fromEntries(Object.keys(agents).map(k=>[k,{...agents[k],entries:[]}]))};
 for(const lang of ['en','it'])for(const id of ['',...ids]){
  const preview=renderBook(lang,id,{catalog:previewCatalog()}),release=renderBook(lang,id,{catalog});
  assert.doesNotMatch(preview,/v\d+\.\d+\.\d+/);assert.ok(release.includes('/releases/tag/v9.8.7">'));
  assert.doesNotMatch(release,/\/(?:blob|tree)\/(?!a{40}\/)/);
 }
 assert.equal(sourceLink('../explorer/','it','it/book/trust/index.html'),'../../explorer/index.html');
});
test('Book rejects Markdown it cannot render',()=>{
 for(const md of ['> note','* item','+ item','- item','1) item','  indented','text\n> note','an *emphasis*','an _emphasis_','![alt](https://example.com/a.png)','open `code','**See [x](https://example.com)**','[*x*](https://example.com)'])assert.throws(()=>renderBody(md,'en','book/index.html'),/Unsupported Book/,md);
});
test('Book repository links resolve to files and headings in this tree',()=>{
 const slug=h=>h.toLowerCase().replace(/[^\p{L}\p{N} _-]/gu,'').replace(/ /g,'-');
 for(const lang of ['en','it'])for(const [,target] of readFileSync(new URL('../book/'+lang+'.md',import.meta.url),'utf8').matchAll(/\]\((\.\.\/[^)]+)\)/g)){
  const [path,fragment]=target.split('#'),url=new URL(path,new URL('../book/',import.meta.url));assert.ok(existsSync(url),target);
  if(fragment)assert.ok([...readFileSync(url,'utf8').matchAll(/^#+ (.+)$/gm)].some(m=>slug(m[1])===fragment),target);
 }
});
