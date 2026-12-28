import {mkdir, writeFile, copyFile, stat, cp} from 'node:fs/promises';
import {readFileSync} from 'node:fs';
import {resolve, dirname, relative, sep, join} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {content, externalLinks, releaseTokens} from './content.mjs';
import {explorerFiles} from '../scripts/build-explorer.mjs';
import {catalogInfo} from '../explorer/catalog.mjs';
import {stringsFor} from '../explorer/strings.mjs';
import {escape,explorerMarkup,sampleControls,sampleCandidates,defaultQuery,lookup,resultCount,queryLabel,queryString} from '../explorer/view.mjs';
import {bookPath,ids as bookIds,renderBook} from '../book/render.mjs';
const source = dirname(fileURLToPath(import.meta.url)), repo = dirname(source);
export const locales = Object.keys(content);
const e=escape;
// Blocking head script: marks JS support (collapsed mobile menu from first paint) and, on the neutral home only, applies the locale preference.
const headScript=readFileSync(new URL('./head.js',import.meta.url),'utf8').trim();
if(/<\/script|<!--/i.test(headScript))throw Error('website/head.js must not contain </script or <!-- because it is inlined');
export const routePath=(locale,route)=>[locale==='en'?'':locale,route,'index.html'].filter(Boolean).join('/');
const href=(from,to)=>relative(dirname(from),to).split(sep).join('/');
// The repository's own catalog: unversioned, so pages built from it are labelled as a development preview.
export const previewCatalog=()=>JSON.parse(readFileSync(join(repo,'api.json'),'utf8'));
// Fills every {token} in a piece of content; an unknown one fails the build instead of reaching a page.
export function fill(value,tokens){
 if(typeof value==='string')return value.replace(/\{(\w+)\}/g,(_,name)=>{if(!Object.hasOwn(tokens,name))throw Error('Unknown content token: '+name);return tokens[name];});
 if(Array.isArray(value))return value.map(v=>fill(v,tokens));
 return value&&typeof value==='object'?Object.fromEntries(Object.entries(value).map(([k,v])=>[k,fill(v,tokens)])):value;
}
function liveSample(locale,ui,catalog,{a,asset,openHref}){
 const t=stringsFor(locale),query=defaultQuery(catalog,'testing'),result=lookup(catalog,query);
 return '<section class="sample" aria-labelledby="sample-title"><p class="eyebrow">'+e(ui.live)+'</p><h2 id="sample-title">'+e(ui.sampleTitle)+'</h2><p>'+e(ui.sampleIntro)+'</p>'
  // Disabled until explorer/sample.mjs has loaded the data; hidden without JavaScript or if the module cannot load (file://).
  +'<form class="sample-form" autocomplete="off"><fieldset id="sample-controls" data-version="'+e(catalog.version??'')+'" disabled><legend>'+e(ui.sampleControls)+'</legend>'+sampleControls(locale,catalog,query)+'</fieldset></form>'
  +'<p id="sample-query" class="query">'+e(queryLabel(locale,query))+'</p><p id="sample-count" class="meta" role="status">'+e(resultCount(locale,result))+'</p>'
  +'<div id="sample-results" class="candidates">'+sampleCandidates(locale,result)+'</div>'
  +'<div class="sample-actions"><a id="sample-open" href="'+e(openHref+queryString(query))+'">'+e(t.openInExplorer)+'</a>'+a(ui.sampleCatalog,'@releaseSource')+a(ui.sampleDownload,'@release')+'</div></section>'
  +'<script type="module" src="'+e(asset('explorer/sample.mjs'))+'" onerror="document.getElementById(\'sample-controls\').hidden=true"></script>';
}
export function render(locale,template,{baseUrl='',catalog=previewCatalog()}={}){
 const info=catalogInfo(catalog),tokens=releaseTokens[locale](info),external=externalLinks(info);
 const {ui,pages}=fill(content[locale],tokens),page=fill(template,tokens),from=routePath(locale,page.route);
 const asset=name=>href(from,name);
 const bookLink=href(from,bookPath(locale));
 const link=(target,lang=locale)=>target.startsWith('@')?external[target.slice(1)]:href(from,routePath(lang,target));
 const a=(label,target,cls='')=>'<a'+(cls?' class="'+cls+'"':'')+' href="'+e(link(target))+'">'+e(label)+'</a>';
 const flow=page.flow?'<section class="flow" aria-labelledby="flow-title"><h2 id="flow-title">'+e(page.flow.title)+'</h2><ol>'+page.flow.steps.map(([h,p])=>'<li><strong>'+e(h)+'</strong><p>'+e(p)+'</p></li>').join('')+'</ol></section>':'';
 const sample=page.route===''||page.route==='model-intelligence'?liveSample(locale,ui,catalog,{a,asset,openHref:link('explorer')}):'';
 const isExplorer=page.route==='explorer';
 const explorer=isExplorer?'<div id="explorer" class="explorer">'+explorerMarkup(locale)+'</div>':'';
 // Absolute alternates/canonical need the published origin; without it they stay relative (fine for preview, not for indexing).
 const url=(lang,route)=>baseUrl?new URL(routePath(lang,route).replace(/index\.html$/,''),baseUrl).href:href(from,routePath(lang,route));
 const alternates=(baseUrl?'<link rel="canonical" href="'+e(url(locale,page.route))+'">':'')+locales.map(lang=>'<link rel="alternate" hreflang="'+lang+'" href="'+e(url(lang,page.route))+'">').join('')+'<link rel="alternate" hreflang="x-default" href="'+e(url('en',page.route))+'">';
 const example=page.example?'<aside class="example"><p class="eyebrow">'+e(page.example.eyebrow??ui.example)+'</p><h2>'+e(page.example.title)+'</h2><p>'+e(page.example.body)+'</p></aside>':'';
 return '<!doctype html>\n<html lang="'+locale+'" data-home="'+(page.route===''&&locale==='en'?'true':'false')+'" data-it-home="'+e(href(from,routePath('it','')))+'"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="color-scheme" content="light dark"><meta name="description" content="'+e(page.intro)+'"><title>'+e(page.name)+' · Modelaka</title><script>'+headScript+'</script>'+alternates+'<link rel="icon" type="image/svg+xml" href="'+e(asset('favicon.svg'))+'"><link rel="stylesheet" href="'+e(asset('style.css'))+'">'+(isExplorer?'<link rel="stylesheet" href="'+e(asset('explorer/style.css'))+'"><script type="module" src="'+e(asset('explorer/app.mjs'))+'"></script>':'')+'</head><body><a class="skip" href="#main">'+e(ui.skip)+'</a><header class="shell masthead"><a class="brand" href="'+e(link(''))+'">model<span>aka</span></a><div class="toplinks">'+a(ui.releases,'@release')+a(ui.github,'@repo')+'<a href="'+e(bookLink)+'">'+e(ui.book)+'</a><nav class="languages" aria-label="'+e(ui.language)+'">'+locales.map(lang=>'<a hreflang="'+lang+'" lang="'+lang+'" data-locale="'+lang+'"'+(lang===locale?' aria-current="true"':'')+' href="'+e(link(page.route,lang))+'">'+lang.toUpperCase()+'</a>').join('')+'</nav></div></header><div class="shell menu-control"><button type="button" id="menu-toggle" aria-expanded="false" aria-controls="product-nav">'+e(ui.menu)+'</button></div><nav id="product-nav" class="shell navigation" aria-label="'+e(ui.nav)+'">'+pages.map(p=>'<a'+(p.route===page.route?' aria-current="page"':'')+' href="'+e(link(p.route))+'">'+e(p.name)+'</a>').join('')+'</nav><main id="main" class="shell"><div class="release-line"><span>'+e(ui.preview)+'</span>'+a(ui.release,'@release')+'</div><section class="hero'+(isExplorer?' compact':'')+'"><p class="eyebrow">'+e(page.eyebrow)+'</p><h1>'+e(page.title)+'</h1><p class="lede">'+e(page.intro)+'</p>'+(page.action?'<div class="hero-actions">'+a(page.action[1],page.action[0],'primary')+(page.secondary?a(page.secondary[1],page.secondary[0],'secondary-action'):'')+'</div>':'')+'</section>'+explorer+sample+flow+(page.sections.length?'<section class="chapters">'+page.sections.map(([h,p],i)=>'<article><span class="index" aria-hidden="true">'+String(i+1).padStart(2,'0')+'</span><div><h2>'+e(h)+'</h2><p>'+e(p)+'</p></div></article>').join('')+'</section>':'')+example+'<aside class="boundary"><h2>'+e(ui.limits)+'</h2><p>'+e(page.note)+'</p></aside><section class="related" aria-label="'+e(ui.read)+'"><h2>'+e(ui.read)+'</h2><ul>'+page.links.map(([label,target])=>'<li>'+a(label,target)+'</li>').join('')+'</ul></section></main><footer class="shell footer"><div><a class="brand" href="'+e(link(''))+'">model<span>aka</span></a><p>'+e(ui.footer)+'</p></div><nav aria-label="'+e(ui.resources)+'">'+'<a href="'+e(bookLink)+'">'+e(ui.book)+'</a>'+a(ui.atlas,'@release')+a(ui.explorer,'explorer')+a(ui.github,'@repo')+'</nav></footer></body></html>\n';
}
// bundle: scripts/build-site.mjs supplies a release catalog and adds the Explorer files itself.
// Otherwise this is a self-contained development preview of the repository's own catalog.
export async function build(output,{baseUrl='',catalog=previewCatalog(),bundle=false}={}){
 if(!bundle&&catalogInfo(catalog).version)throw Error('Release data is published only by scripts/build-site.mjs, which checks it against its manifest.');
 if(baseUrl&&!/^https:\/\/[^/?#]+\/([^?#]*\/)?$/.test(baseUrl))throw Error('Base URL must be https://, end with / and have no query or fragment');
 const root=resolve(output);
 if(root===source||root.startsWith(source+sep))throw Error('Use an output directory outside the website source.');
 try{await stat(root);throw Error('Output already exists; choose a fresh directory.');}catch(err){if(err.code!=='ENOENT')throw err;}
 await mkdir(root,{recursive:true});
 for(const locale of locales){
  for(const page of content[locale].pages){
   const file=join(root,routePath(locale,page.route));
   await mkdir(dirname(file),{recursive:true});
   await writeFile(file,render(locale,page,{baseUrl,catalog}),'utf8');
  }
 }
 for(const locale of locales)for(const id of ['',...bookIds]){
  const file=join(root,bookPath(locale,id));
  await mkdir(dirname(file),{recursive:true});
  await writeFile(file,renderBook(locale,id,{baseUrl,headScript,catalog}),'utf8');
 }
 for(const name of ['style.css','favicon.svg'])await copyFile(join(source,name),join(root,name));
 await mkdir(join(root,'brand'),{recursive:true});
 for(const name of ['modelaka-light.svg','modelaka-dark.svg'])await copyFile(join(source,'brand',name),join(root,'brand',name));
 if(!bundle){
  for(const name of explorerFiles.filter(f=>f!=='explorer/index.html')){await mkdir(dirname(join(root,name)),{recursive:true});await copyFile(join(repo,name),join(root,name));}
  await writeFile(join(root,'api.json'),JSON.stringify(catalog)+'\n','utf8');
  await cp(join(repo,'docs/evidence'),join(root,'docs/evidence'),{recursive:true});// unversioned data links its evidence relatively
 }
 return root;
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
 const args=process.argv.slice(2),at=args.indexOf('--base-url'),baseUrl=at<0?'':args[at+1],rest=args.filter((_,i)=>at<0||(i!==at&&i!==at+1)),[out]=rest;
 if(rest.length!==1||out.startsWith('-')||(at>=0&&(!baseUrl||baseUrl.startsWith('-')))){console.error('Usage: node website/build.mjs <new-output-directory> [--base-url https://host/path/]');process.exitCode=1;}
 else{if(!baseUrl)console.warn('Note: no --base-url, so hreflang alternates are relative and no canonical is emitted (preview build).');await build(out,{baseUrl});}
}
