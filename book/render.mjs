// A deliberately restricted Markdown projection of the two reviewed manuscripts.
import {readFileSync} from 'node:fs';
import {dirname,relative,sep} from 'node:path';
import {externalLinks,releaseTokens} from '../website/content.mjs';
import {catalogInfo} from '../explorer/catalog.mjs';
import {escape} from '../explorer/view.mjs';
export const ids=['architecture','identity','intelligence','integration','trust','maintenance','boundaries'];
const langs=['en','it'];
const github='https://github.com/nomed/modelaka';
const e=escape;
export const bookPath=(lang,id='')=>[lang==='en'?'':lang,'book',id,'index.html'].filter(Boolean).join('/');
const sitePath=(lang,route='')=>[lang==='en'?'':lang,route,'index.html'].filter(Boolean).join('/');
export const relativeLink=(from,to)=>relative(dirname(from),to).split(sep).join('/');
const source=lang=>readFileSync(new URL('./'+lang+'.md',import.meta.url),'utf8').replace(/\r\n/g,'\n');
export function parseBook(md){
 const matches=[...md.matchAll(/^<a id="([a-z-]+)"><\/a>\n## (.+)$/gm)];
 if(JSON.stringify(matches.map(m=>m[1]))!==JSON.stringify(ids))throw Error('Book chapters missing or out of order');
 const intro=md.slice(0,matches[0].index).split('\n\n')[2]?.trim();
 if(!intro)throw Error('Book introduction missing');
 return {intro,chapters:matches.map((m,i)=>({id:m[1],title:m[2],body:md.slice(m.index+m[0].length,matches[i+1]?.index??md.length).trim()}))};
}
export const editions=Object.fromEntries(langs.map(l=>[l,parseBook(source(l))]));
const labels={
 en:{book:'Product Book',website:'Website',contents:'Chapters',skip:'Skip to content',lang:'Language',prev:'Previous chapter',next:'Next chapter',start:'Start reading',explorer:'Catalog Explorer',intro:'Book contents',repo:'Repository',notice:'Architecture, concepts and integration',index:'Book index',menu:'Chapters',pager:'Previous and next chapter',code:'Code',table:'Table'},
 it:{book:'Product Book',website:'Website',contents:'Capitoli',skip:'Vai al contenuto',lang:'Lingua',prev:'Capitolo precedente',next:'Capitolo successivo',start:'Inizia a leggere',explorer:'Catalog Explorer',intro:'Indice del Book',repo:'Repository',notice:'Architettura, concetti e integrazione',index:'Indice del Book',menu:'Capitoli',pager:'Capitolo precedente e successivo',code:'Codice',table:'Tabella'}
};
const anchor=(label,href,attrs='')=>'<a href="'+e(href)+'"'+attrs+'>'+e(label)+'</a>';
// Repository links point at the source commit of the release being published, or at main in a preview.
export function sourceLink(target,lang,from,ref='main'){
 if(target.startsWith('https://'))return target;
 if(target.startsWith('#')){const id=target.slice(1);if(!ids.includes(id))throw Error('Unknown chapter '+id);return relativeLink(from,bookPath(lang,id))+target;}
 if(target==='../website/')return relativeLink(from,sitePath(lang));
 if(target==='../explorer/')return relativeLink(from,sitePath(lang,'explorer'));
 if(!/^\.\.\/[a-zA-Z0-9._/-]+(?:#[a-zA-Z0-9_-]+)?$/.test(target)||target.slice(3).split('/').includes('..'))throw Error('Unsupported Book link '+target);
 const [path,fragment]=target.slice(3).split('#');
 return github+'/'+(path.endsWith('/')?'tree':'blob')+'/'+ref+'/'+path+(fragment?'#'+fragment:'');
}
// Text outside the supported tokens must not carry other Markdown: it would be published literally.
const plain=t=>{if(/[*\x60]|!\[|\]\(|(^|\s)_\S/.test(t))throw Error('Unsupported Book inline Markdown: '+t);return e(t);};
function inline(s,lang,from,ref){
 // Tokenize supported inline Markdown before escaping; raw HTML is always escaped.
 const re=/\x60([^\x60]+)\x60|\*\*([^*]+)\*\*|\[([^\]]+)\]\(([^)]+)\)/g;let out='',at=0;
 for(const m of s.matchAll(re)){const before=s.slice(at,m.index);if(m[3]&&before.endsWith('!'))throw Error('Unsupported Book image: '+m[0]);out+=plain(before.replace(/!$/,''))+(before.endsWith('!')?'!':'');out+=m[1]?'<code>'+e(m[1])+'</code>':m[2]?'<strong>'+plain(m[2])+'</strong>':(plain(m[3]),anchor(m[3],sourceLink(m[4],lang,from,ref)));at=m.index+m[0].length;}
 return out+plain(s.slice(at));
}
export function renderBody(md,lang,from,ref){
 const lines=md.split('\n'),out=[];let i=0;
 const inl=s=>inline(s,lang,from,ref);
 const isBlock=s=>/^(```|### |\| |\d+\. )/.test(s);
 while(i<lines.length){
  const line=lines[i];if(!line.trim()){i++;continue;}
  if(line.startsWith('```')){const code=[];i++;while(i<lines.length&&lines[i]!=='```')code.push(lines[i++]);if(i===lines.length)throw Error('Unclosed code fence');i++;out.push('<pre tabindex="0" role="region" aria-label="'+e(labels[lang].code)+'"><code>'+e(code.join('\n'))+'</code></pre>');continue;}
  if(line.startsWith('### ')){out.push('<h2>'+inl(line.slice(4))+'</h2>');i++;continue;}
  if(line.startsWith('| ')){const rows=[];while(i<lines.length&&lines[i].startsWith('| '))rows.push(lines[i++].trim().slice(1,-1).split('|').map(s=>s.trim()));if(rows.length<3||rows[1].some(v=>!/^:?-{3,}:?$/.test(v))||rows.some(r=>r.length!==rows[0].length))throw Error('Invalid Book table');out.push('<div class="table-wrap" tabindex="0" role="region" aria-label="'+e(labels[lang].table)+'"><table><thead><tr>'+rows[0].map(v=>'<th scope="col">'+inl(v)+'</th>').join('')+'</tr></thead><tbody>'+rows.slice(2).map(row=>'<tr>'+row.map(v=>'<td>'+inl(v)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>');continue;}
  if(/^\d+\. /.test(line)){const items=[];while(i<lines.length&&/^\d+\. /.test(lines[i]))items.push('<li>'+inl(lines[i++].replace(/^\d+\. /,''))+'</li>');out.push('<ol>'+items.join('')+'</ol>');continue;}
  const p=[];do{if(/^(#|<|>|[-*+] |\s|\d+\) |[-*_=]{3,}$)/.test(lines[i]))throw Error('Unsupported Book block: '+lines[i]);p.push(lines[i++]);}while(i<lines.length&&lines[i].trim()&&!isBlock(lines[i]));out.push('<p>'+inl(p.join(' '))+'</p>');
 }
 return out.join('\n');
}
export function renderBook(lang,id,{baseUrl='',headScript='',catalog}){
 const info=catalogInfo(catalog);
 const ui=labels[lang],book=editions[lang],from=bookPath(lang,id),href=(to,l=lang)=>relativeLink(from,bookPath(l,to)),chapter=book.chapters.find(c=>c.id===id),n=ids.indexOf(id);
 if(id&&!chapter)throw Error('Unknown Book chapter '+id);
 const title=chapter?chapter.title:ui.intro;
 const description=chapter?chapter.body.split('\n\n').find(b=>/^[^#|\x60\d]/.test(b)).replace(/\n/g,' ').replace(/\[([^\]]+)\]\([^)]+\)/g,'$1').replace(/[*\x60]/g,''):book.intro;
 const url=l=>baseUrl?new URL(bookPath(l,id).replace(/index\.html$/,''),baseUrl).href:href(id,l);
 const meta=(baseUrl?'<link rel="canonical" href="'+e(url(lang))+'">':'')+langs.map(l=>'<link rel="alternate" hreflang="'+l+'" href="'+e(url(l))+'">').join('')+'<link rel="alternate" hreflang="x-default" href="'+e(url('en'))+'">';
 const nav='<nav id="product-nav" class="book-nav navigation" aria-label="'+e(ui.contents)+'">'+anchor(ui.index,href(''),id?'':' aria-current="page"')+book.chapters.map(c=>anchor(c.title,href(c.id),c.id===id?' aria-current="page"':'')).join('')+'</nav>';
 const body=chapter?renderBody(chapter.body,lang,from,info.sourceCommit??undefined):'<p class="lede">'+e(book.intro)+'</p><ol class="book-index">'+book.chapters.map(c=>'<li>'+anchor(c.title,href(c.id))+'</li>').join('')+'</ol>';
 const footer=chapter?'<nav class="chapter-turn" aria-label="'+e(ui.pager)+'">'+(n>0?anchor(ui.prev+': '+book.chapters[n-1].title,href(ids[n-1])):anchor(ui.index,href('')))+(n<ids.length-1?anchor(ui.next+': '+book.chapters[n+1].title,href(ids[n+1])):anchor(ui.index,href('')))+'</nav>':anchor(ui.start,href(ids[0]),' class="primary"');
 return '<!doctype html>\n<html lang="'+lang+'" data-home="false" data-it-home="'+e(href('','it'))+'"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="color-scheme" content="light dark"><meta name="description" content="'+e(description)+'"><title>'+e(title)+' · Modelaka Product Book</title><script>'+headScript+'</script>'+meta+'<link rel="icon" type="image/svg+xml" href="'+e(relativeLink(from,'favicon.svg'))+'"><link rel="stylesheet" href="'+e(relativeLink(from,'style.css'))+'"></head><body class="book"><a class="skip" href="#main">'+e(ui.skip)+'</a><header class="shell masthead"><a class="brand" href="'+e(relativeLink(from,sitePath(lang)))+'">model<span>aka</span></a><div class="toplinks">'+anchor(ui.website,relativeLink(from,sitePath(lang)))+anchor(ui.book,href(''))+'<nav class="languages" aria-label="'+e(ui.lang)+'">'+langs.map(l=>anchor(l.toUpperCase(),href(id,l),' hreflang="'+l+'" lang="'+l+'" data-locale="'+l+'"'+(l===lang?' aria-current="true"':''))).join('')+'</nav></div></header><div class="shell menu-control"><button type="button" id="menu-toggle" aria-expanded="false" aria-controls="product-nav">'+e(ui.menu)+'</button></div><div class="shell book-layout"><aside class="book-sidebar">'+nav+'</aside><main id="main" class="book-main"'+(id?' data-chapter="'+e(id)+'"':'')+'><p class="eyebrow">'+e(ui.book)+' · '+e(ui.notice)+'</p><h1'+(id?' id="'+e(id)+'"':'')+'>'+e(title)+'</h1><p class="book-release">'+anchor(releaseTokens[lang](info).releaseLine,externalLinks(info).release)+'</p><article class="book-prose">'+body+'</article>'+footer+'</main></div><footer class="shell footer">'+anchor(ui.website,relativeLink(from,sitePath(lang)))+anchor(ui.explorer,relativeLink(from,sitePath(lang,'explorer')))+anchor(ui.repo,github)+'</footer></body></html>\n';
}
