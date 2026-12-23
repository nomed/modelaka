// Live sample on the website pages: the page is already rendered at build time and stays valid
// without this script; the script only makes the three selectors work on the bundled catalog.
import {discover} from '../scripts/discover.mjs';
import {catalogInfo} from './catalog.mjs';
import {stringsFor} from './strings.mjs';
import {sampleCandidates,queryLabel,queryString} from './view.mjs';
const $=id=>document.getElementById(id),locale=document.documentElement.lang,controls=$('sample-controls');
try{
  const response=await fetch(new URL('../api.json',import.meta.url));
  if(!response.ok)throw Error('HTTP '+response.status);
  const catalog=await response.json();
  // The labels around the sample name the release it was built from: never mix in another one.
  if((catalogInfo(catalog).version??'')!==controls.dataset.version)throw Error('catalog version differs from this page');
  const update=()=>{
    const query={task:$('sample-task').value,complexity:$('sample-complexity').value,priority:$('sample-priority').value},result=discover(catalog,query);
    $('sample-query').textContent=queryLabel(locale,query);
    $('sample-count').textContent=stringsFor(locale).candidates(result.candidates.length);
    $('sample-results').innerHTML=sampleCandidates(locale,result);
    const link=$('sample-open'),url=new URL(link.href);url.search=queryString(query);link.href=url.href;
  };
  controls.addEventListener('change',update);
  controls.disabled=false;
}catch(err){controls.hidden=true;console.warn('Live sample not available: '+err.message);}
