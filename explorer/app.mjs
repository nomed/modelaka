import {discover} from '../scripts/discover.mjs';
import {catalogInfo,inventory,versionsFor,evidenceUrl,inventoryPage} from './catalog.mjs';
import {stringsFor,taskLabel,valueLabel} from './strings.mjs';
import {explorerMarkup,queryFrom} from './view.mjs';
const $=id=>document.getElementById(id);
const locale=document.documentElement.lang,t=stringsFor(locale),label=id=>valueLabel(t,id);
if(!$('content'))$('explorer').innerHTML=explorerMarkup(locale);// standalone page; the website ships it in the HTML
let catalog=null,page=1,loadSequence=0,localImport=false;
function element(tag,value,cls){
  const n=document.createElement(tag);if(value!==undefined)n.textContent=String(value);if(cls)n.className=cls;return n;
}
function replaceOptions(select,items,preferred=''){
  select.replaceChildren(...items.map(([v,label])=>{const o=element('option',label);o.value=v;return o;}));
  if(items.some(([v])=>v===preferred))select.value=preferred;
}
function sources(parent,links){
  const line=element('div',undefined,'sources');
  for(const [i,s] of (Array.isArray(links)?links:[]).entries()){
    const url=evidenceUrl(s,catalog.sourceCommit,localImport?null:import.meta.url);
    if(!url)continue;
    const a=element('a',t.source(i+1));a.href=url;a.title=s;a.target='_blank';a.rel='noopener noreferrer';line.append(a);
  }
  if(line.childElementCount)parent.append(line);
}
function fact(parent,text,cls='muted'){parent.append(element('p',text,cls));}
// Catalog text, published in English whatever the page language is.
function data(parent,text){const p=element('p',text,'detail');if(t!==stringsFor('en'))p.lang='en';parent.append(p);}
const release=v=>v+(v.includes('-')?t.prerelease:'');
function card(title,kind){
  const row=element('article',undefined,'result'),head=element('div',undefined,'result-head');
  head.append(element('h3',title));if(kind)head.append(element('span',label(kind),'kind '+kind));row.append(head);return row;
}
function renderTask(){
  if(!catalog)return;
  const query={task:$('task').value,complexity:$('complexity').value,priority:$('priority').value};
  $('task-definition').textContent=catalog.taskTypes[query.task]??'';
  const results=discover(catalog,query).candidates;
  $('task-count').textContent=t.candidates(results.length);
  const nodes=results.map(result=>{
    const row=card(result.canonicalModelId);
    fact(row,label(result.evidence.method)+' · '+t.reviewed+' '+result.evidence.reviewedOn);
    for(const rec of result.recommendations){data(row,rec.rationale);if(rec.reasoningEffort)fact(row,t.effort+rec.reasoningEffort);}
    sources(row,result.evidence.sources);
    const binding=element('div',undefined,'binding');
    if(!result.verifiedBindings.length)fact(binding,t.noBinding,'detail');
    else for(const b of result.verifiedBindings){fact(binding,b.harness+' · '+release(b.harnessVersion)+' · '+b.nativeModelId,'detail');fact(binding,t.verified+' '+b.verified.date+' · '+label(b.verified.method));sources(binding,b.sources);}
    fact(binding,localImport?t.importedClaims:t.runtime);
    row.append(binding);return row;
  });
  $('task-results').replaceChildren(...(nodes.length?nodes:[element('p',t.noCandidates,'note')]));
}
function renderVersions(){
  replaceOptions($('version'),[['',t.allVersions],['unscoped',t.unscoped],...versionsFor(catalog,$('agent').value).map(v=>[v,release(v)])]);
}
function renderInventory(){
  if(!catalog)return;
  const agent=$('agent').value;
  const rows=inventory(catalog,{agent,version:$('version').value,kind:$('kind').value,search:$('search').value});
  const slice=inventoryPage(rows,page);page=slice.page;
  $('inventory-count').textContent=t.entries(rows.length,rows.filter(x=>x.entry.kind==='exact'&&x.entry.verified).length)+(rows.length?t.showing(slice.start,slice.end):'');
  $('pager').hidden=slice.pages===1;
  $('page-label').textContent=t.page(page,slice.pages);
  $('previous').disabled=page===1;$('next').disabled=page===slice.pages;
  const coverage=$('coverage');coverage.replaceChildren();coverage.hidden=!agent;
  if(agent){
    const rel=catalog.agents[agent].release,unknown=label('unknown');
    fact(coverage,t.latest(rel?.latestVersion??unknown,rel?.lastCheckedAt??unknown),'detail');
    fact(coverage,t.coverage(label(rel?.coverage?.state??'unknown'),rel?.coverage?.verified??unknown),'detail');
    if(rel?.releaseSource)sources(coverage,[rel.releaseSource]);
  }
  $('inventory-results').replaceChildren(...(slice.rows.length?slice.rows.map(({harness,entry:e})=>{
    const row=card(e.nativeModelId,e.kind);
    fact(row,harness+' · '+(e.harnessVersions.map(release).join(', ')||t.unscoped.toLowerCase())+' · '+t.status+label(e.status));
    fact(row,t.canonical+(e.kind==='exact'&&e.verified?e.canonicalModelId:t.unresolved),'detail');
    data(row,e.summary);
    data(row,e.useWhen);
    fact(row,t.observedLabel+(e.observed?e.observed.date+' · '+label(e.observed.method):t.notRecorded)+' | '+t.verifiedLabel+(e.verified?e.verified.date+' · '+label(e.verified.method):t.notEstablished));
    sources(row,e.sources);return row;
  }):[element('p',t.noEntries,'note')]));
}
function load(next,name,imported=false){
  const info=catalogInfo(next);
  catalog=next;localImport=imported;
  $('source-name').textContent=(imported?t.localImport:'')+(info.version?t.release+info.version:t.preview)+' · '+name;
  $('source-detail').textContent=(info.sourceCommit?t.commit(info.sourceCommit):t.unversioned)+(imported?t.importedIdentity:'');
  $('metrics').replaceChildren(...[info.agents,info.entries,info.exact,info.models].map((count,i)=>{const x=element('div',undefined,'metric');x.append(element('strong',count),element('span',t.metrics[i],'muted'));return x;}));
  replaceOptions($('task'),Object.keys(next.taskTypes).sort().map(k=>[k,taskLabel(t,k)]),'feature-implementation');
  if(!imported)for(const [id,value] of Object.entries(queryFrom(location.search,next)))$(id).value=value;
  replaceOptions($('agent'),[['',t.allAgents],...Object.keys(next.agents).sort().map(k=>[k,k])]);
  $('kind').value='';$('search').value='';page=1;renderVersions();renderTask();renderInventory();
  $('content').hidden=false;$('error').hidden=true;
}
function fail(err){$('error').textContent=t.loadError+err.message+'. '+(catalog?t.keepsPrevious:t.openValid);$('error').hidden=false;}
function resetInventory(){page=1;renderInventory();}
for(const id of ['task','complexity','priority'])$(id).addEventListener('change',renderTask);
$('agent').addEventListener('change',()=>{renderVersions();resetInventory();});
for(const id of ['kind','version'])$(id).addEventListener('change',resetInventory);
$('search').addEventListener('input',resetInventory);
$('previous').addEventListener('click',()=>{page--;renderInventory();});
$('next').addEventListener('click',()=>{page++;renderInventory();});
for(const [tab,panel,otherTab,otherPanel] of [['task-tab','task-panel','agent-tab','agent-panel'],['agent-tab','agent-panel','task-tab','task-panel']]){
  $(tab).addEventListener('click',()=>{$(tab).setAttribute('aria-pressed','true');$(otherTab).setAttribute('aria-pressed','false');$(panel).hidden=false;$(otherPanel).hidden=true;});
}
$('catalog-file').addEventListener('change',async ev=>{
  const file=ev.target.files?.[0];if(!file)return;
  const sequence=++loadSequence;ev.target.value='';
  try{if(file.size>20*1024*1024)throw Error(t.tooLarge);const next=JSON.parse(await file.text());if(sequence===loadSequence)load(next,file.name,true);}catch(err){if(sequence===loadSequence)fail(err);}
});
(async()=>{const sequence=loadSequence;try{const response=await fetch(new URL('../api.json',import.meta.url));if(!response.ok)throw Error('HTTP '+response.status);const next=await response.json();if(sequence===loadSequence)load(next,t.bundled);}catch(err){if(sequence===loadSequence)fail(err);}})();
