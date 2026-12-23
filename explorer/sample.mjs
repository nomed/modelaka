// Live sample on the website pages: the page is already rendered at build time and stays valid
// without this script; the script only makes the three selectors work on the bundled catalog.
import {catalogInfo} from './catalog.mjs';
import {allQuery,filterOptions,lookup,queryFrom,queryLabel,queryString,resultCount,sampleCandidates,setOptions} from './view.mjs';
const $=id=>document.getElementById(id),locale=document.documentElement.lang,controls=$('sample-controls');
try{
  const response=await fetch(new URL('../api.json',import.meta.url));
  if(!response.ok)throw Error('HTTP '+response.status);
  const catalog=await response.json();
  // The labels around the sample name the release it was built from: never mix in another one.
  if((catalogInfo(catalog).version??'')!==controls.dataset.version)throw Error('catalog version differs from this page');
  const update=query=>{
    const result=lookup(catalog,query);
    for(const [key,items] of Object.entries(filterOptions(locale,catalog,query)))setOptions($('sample-'+key),items,query[key]);
    $('sample-query').textContent=queryLabel(locale,query);
    $('sample-count').textContent=resultCount(locale,result);
    $('sample-results').innerHTML=sampleCandidates(locale,result);
    const link=$('sample-open'),url=new URL(link.href);url.search=queryString(query);link.href=url.href;
  };
  controls.addEventListener('change',()=>update(Object.fromEntries(Object.keys(allQuery).map(key=>[key,$('sample-'+key).value]))));
  $('sample-results').addEventListener('click',event=>{
    const button=event.target.closest('button[data-query]');if(!button)return;
    update(queryFrom(button.dataset.query,catalog));$('sample-task').focus();
  });
  controls.disabled=false;
}catch(err){controls.hidden=true;console.warn('Live sample not available: '+err.message);}
