import {mkdir, writeFile, copyFile, stat} from 'node:fs/promises';
import {resolve, dirname, relative, sep, join} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {content, external} from './content.mjs';
import {selectionExample,italianRationale} from './example.mjs';
const source = dirname(fileURLToPath(import.meta.url));
export const locales = Object.keys(content);
export const escape = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const e=escape;
export const routePath=(locale,route)=>[locale==='en'?'':locale,route,'index.html'].filter(Boolean).join('/');
const href=(from,to)=>relative(dirname(from),to).split(sep).join('/');
export function render(locale,page){
 const {ui,pages}=content[locale], from=routePath(locale,page.route);
 const asset=name=>href(from,name);
 const link=(target,lang=locale)=>target.startsWith('@')?external[target.slice(1)]:href(from,routePath(lang,target));
 const a=(label,target,cls='')=>'<a'+(cls?' class="'+cls+'"':'')+' href="'+e(link(target))+'">'+e(label)+'</a>';
 const flow=page.flow?'<section class="flow" aria-labelledby="flow-title"><h2 id="flow-title">'+e(page.flow.title)+'</h2><ol>'+page.flow.steps.map(([h,p])=>'<li><strong>'+e(h)+'</strong><p>'+e(p)+'</p></li>').join('')+'</ol></section>':'';
 const sample=page.route===''||page.route==='model-intelligence'?'<section class="sample" aria-labelledby="sample-title"><p class="eyebrow">'+e(ui.example)+'</p><h2 id="sample-title">'+e(ui.sampleTitle)+'</h2><p>'+e(ui.sampleIntro)+'</p><p class="query">'+e(ui.sampleQuery)+'</p><div class="candidates">'+selectionExample.candidates.map(item=>{const original=item.recommendations.map(r=>r.rationale).join(' ');const rationale=locale==='it'?italianRationale[item.canonicalModelId]:original;if(!rationale)throw Error('Missing reviewed example translation: '+item.canonicalModelId);return '<article class="candidate"><h3>'+e(item.canonicalModelId)+'</h3><p>'+e(rationale)+'</p>'+(locale==='it'?'<details><summary>'+e(ui.sampleOriginal)+'</summary><p lang="en">'+e(original)+'</p></details>':'')+'<p class="meta">'+e(ui.sampleEvidence)+' <time datetime="'+e(item.evidence.reviewedOn)+'">'+e(new Intl.DateTimeFormat(locale,{dateStyle:'medium',timeZone:'UTC'}).format(new Date(item.evidence.reviewedOn+'T00:00:00Z')) )+'</time></p><ul class="evidence-links">'+item.evidence.sources.map((url,i)=>'<li><a href="'+e(url)+'">'+e(ui.sampleSource)+' '+(i+1)+'</a></li>').join('')+'</ul><p class="binding"><strong>'+e(ui.sampleBindings)+': '+item.verifiedBindings.length+'</strong>'+(item.verifiedBindings.length===0?'<br>'+e(ui.sampleNoBindings):'')+'</p></article>'}).join('')+'</div><div class="sample-actions">'+a(ui.sampleCatalog,'@releaseSource')+a(ui.sampleDownload,'@release')+'</div></section>':'';
 const example=page.example?'<aside class="example"><p class="eyebrow">'+e(ui.example)+'</p><h2>'+e(page.example.title)+'</h2><p>'+e(page.example.body)+'</p></aside>':'';
 return '<!doctype html>\n<html lang="'+locale+'" data-home="'+(page.route===''&&locale==='en'?'true':'false')+'" data-it-home="'+e(href(from,routePath('it','')))+'"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="color-scheme" content="light dark"><meta name="description" content="'+e(page.intro)+'"><title>'+e(page.name)+' · Modelaka</title><link rel="stylesheet" href="'+e(asset('style.css'))+'"><script defer src="'+e(asset('locale.js'))+'"></script></head><body><a class="skip" href="#main">'+e(ui.skip)+'</a><header class="shell masthead"><a class="brand" href="'+e(link(''))+'">model<span>aka</span></a><div class="toplinks">'+a(ui.releases,'@release')+a(ui.github,'@repo')+'<nav class="languages" aria-label="'+e(ui.language)+'">'+locales.map(lang=>'<a hreflang="'+lang+'" lang="'+lang+'" data-locale="'+lang+'"'+(lang===locale?' aria-current="true"':'')+' href="'+e(link(page.route,lang))+'">'+lang.toUpperCase()+'</a>').join('')+'</nav></div></header><div class="shell menu-control"><button type="button" id="menu-toggle" hidden aria-expanded="true" aria-controls="product-nav">'+e(ui.menu)+'</button></div><nav id="product-nav" class="shell navigation" aria-label="'+e(ui.nav)+'">'+pages.map(p=>'<a'+(p.route===page.route?' aria-current="page"':'')+' href="'+e(link(p.route))+'">'+e(p.name)+'</a>').join('')+'</nav><main id="main" class="shell"><div class="release-line"><span>'+e(ui.preview)+'</span>'+a(ui.release+' v0.2.0','@release')+'</div><section class="hero"><p class="eyebrow">'+e(page.eyebrow)+'</p><h1>'+e(page.title)+'</h1><p class="lede">'+e(page.intro)+'</p>'+'<div class="hero-actions">'+a(page.action[1],page.action[0],'primary')+(page.secondary?a(page.secondary[1],page.secondary[0],'secondary-action'):'')+'</div></section>'+sample+flow+'<section class="chapters">'+page.sections.map(([h,p],i)=>'<article><span class="index" aria-hidden="true">'+String(i+1).padStart(2,'0')+'</span><div><h2>'+e(h)+'</h2><p>'+e(p)+'</p></div></article>').join('')+'</section>'+example+'<aside class="boundary"><h2>'+e(ui.limits)+'</h2><p>'+e(page.note)+'</p></aside><section class="related" aria-label="'+e(ui.read)+'"><h2>'+e(ui.read)+'</h2><ul>'+page.links.map(([label,target])=>'<li>'+a(label,target)+'</li>').join('')+'</ul></section></main><footer class="shell footer"><div><a class="brand" href="'+e(link(''))+'">model<span>aka</span></a><p>'+e(ui.footer)+'</p></div><nav aria-label="'+e(ui.resources)+'">'+a(ui.book,'@design')+a(ui.atlas,'@release')+a(ui.explorer,'@explorer')+a(ui.github,'@repo')+'</nav></footer></body></html>\n';
}
export async function build(output){
 const root=resolve(output);
 if(root===source||root.startsWith(source+sep))throw Error('Use an output directory outside the website source.');
 try{await stat(root);throw Error('Output already exists; choose a fresh directory.');}catch(err){if(err.code!=='ENOENT')throw err;}
 await mkdir(root,{recursive:true});
 for(const locale of locales){
  for(const page of content[locale].pages){
   const file=join(root,routePath(locale,page.route));
   await mkdir(dirname(file),{recursive:true});
   await writeFile(file,render(locale,page),'utf8');
  }
 }
 for(const name of ['style.css','locale.js'])await copyFile(join(source,name),join(root,name));
 return root;
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
 if(!process.argv[2]){console.error('Usage: node website/build.mjs <new-output-directory>');process.exitCode=1;}
 else await build(process.argv[2]);
}
