import {catalogInfo,inventory,versionOptions,evidenceUrl,inventoryPage} from './catalog.mjs';
import {stringsFor,valueLabel} from './strings.mjs';
import {allQuery,claimCoverage,comparisonMarkup,lifecycleMarkup,defaultQuery,explorerMarkup,explorerSearch,filterOptions,inventoryFrom,kinds,lookup,notice,qualityMarkup,queryFrom,queryLabel,resultCount,setOptions} from './view.mjs';
import {lifecycleProjection} from '../knowledge/lifecycle.mjs';
import {validateGaps} from '../knowledge/coverage.mjs';
const $=id=>document.getElementById(id);
const locale=document.documentElement.lang,t=stringsFor(locale),label=id=>valueLabel(t,id);
if(!$('content'))$('explorer').innerHTML=explorerMarkup(locale);// standalone page; the website ships it in the HTML
let catalog=null,query=allQuery,page=1,loadSequence=0,localImport=false,lifecycle=null,siteModels=[],gaps=false;
function element(tag,value,cls){
  const n=document.createElement(tag);if(value!==undefined)n.textContent=String(value);if(cls)n.className=cls;return n;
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
  for(const [key,items] of Object.entries(filterOptions(locale,catalog,query)))setOptions($(key),items,query[key]);
  $('task-definition').textContent=query.task==='all'?'':catalog.taskTypes[query.task];
  $('task-definition').hidden=query.task==='all';
  const found=lookup(catalog,query);
  $('task-count').textContent=resultCount(locale,found);
  $('candidate-comparison').innerHTML=comparisonMarkup(locale,found);
  const nodes=found.candidates.map(result=>{
    const row=card(result.canonicalModelId);
    fact(row,label(result.evidence.method)+' · '+t.reviewed+' '+result.evidence.reviewedOn);
    fact(row,claimCoverage(locale,result.recommendations));
    for(const rec of result.recommendations){
      fact(row,queryLabel(locale,rec));data(row,rec.rationale);
      if(rec.reasoningEffort)fact(row,t.effort+rec.reasoningEffort);
      if(!rec.evidence){fact(row,t.profileEvidence);continue;}
      const evidence=element('div',undefined,'binding');
      fact(evidence,t.claimEvidence);
      const url=evidenceUrl(rec.evidence.source,catalog.sourceCommit,null);
      if(url){const a=element('a',t.claimEvidence);a.href=url;a.target='_blank';a.rel='noopener noreferrer';evidence.append(a);}
      fact(evidence,t.claimLocator);data(evidence,rec.evidence.locator);
      fact(evidence,t.claimLimits);data(evidence,rec.evidence.limitations);
      row.append(evidence);
    }
    sources(row,result.evidence.sources);
    const binding=element('div',undefined,'binding');
    if(!result.verifiedBindings.length)fact(binding,t.noBinding,'detail');
    else for(const b of result.verifiedBindings){fact(binding,b.harness+' · '+release(b.harnessVersion)+' · '+b.nativeModelId,'detail');fact(binding,t.verified+' '+b.verified.date+' · '+label(b.verified.method));sources(binding,b.sources);}
    fact(binding,localImport?t.importedClaims:t.runtime);
    row.append(binding);return row;
  });
  $('task-results').innerHTML=notice(locale,found);
  $('task-results').append(...nodes);
}
// Every option carries the number of entries it would show with the other filters unchanged.
function renderInventoryFilters(filters){
  const options={
    agent:[['',t.allAgents],...Object.keys(catalog.agents).sort().map(id=>[id,id])],
    version:[['',t.allVersions],...versionOptions(catalog,filters.agent).map(v=>[v,v==='unscoped'?t.unscoped:release(v)])],
    kind:[['',t.allKinds],...kinds.map(k=>[k,label(k)])]
  };
  for(const [key,items] of Object.entries(options))setOptions($(key),items.map(([value,text])=>[value,t.option(text,inventory(catalog,{...filters,[key]:value,...(key==='agent'&&value!==filters.agent?{version:''}:{})}).length)]),filters[key]);
  $('version-hint').hidden=Boolean(filters.agent);
}
const inventoryFilters=()=>Object.fromEntries(['agent','version','kind','search'].map(id=>[id,$(id).value]));
function renderInventory(){
  if(!catalog)return;
  const filters=inventoryFilters(),{agent}=filters,rows=inventory(catalog,filters);
  renderInventoryFilters(filters);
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
  }):[noEntries(agent)]));
}
function noEntries(agent){
  const box=element('div',undefined,'notice'),button=element('button',t.clearFilters);
  button.type='button';button.addEventListener('click',()=>{setInventory({});changed(renderInventory);$('agent').focus();});
  box.append(element('p',agent&&!catalog.agents[agent].entries.length?t.noAgentEntries:t.noEntries),button);return box;
}
function setInventory({agent='',version='',kind='',search='',page:wanted=1}){
  renderInventoryFilters({agent,version,kind,search});$('search').value=search;page=wanted;
}
function showAgents(agents){
  for(const [tab,panel,on] of [['task-tab','task-panel',!agents],['agent-tab','agent-panel',agents]]){$(tab).setAttribute('aria-pressed',String(on));$(panel).hidden=!on;}
}
// Renders a change made by the reader and keeps the address shareable. An imported file has no address.
function changed(render){
  render();if(localImport)return;
  const url=new URL(location.href);
  url.search=explorerSearch(url.search,{query,agents:!$('agent-panel').hidden,inventory:{...inventoryFilters(),page}});
  try{history.replaceState(history.state,'',url);}catch{}// browsers limit how often this may run
}
function renderLifecycle(){if(lifecycle)$('provider-lifecycle').innerHTML=lifecycleMarkup(locale,lifecycle,siteModels);}
// The reasons were reviewed for the bundled catalog only, so an imported one gets no coverage section.
function renderQuality(){$('knowledge-quality').innerHTML=qualityMarkup(locale,catalog,new Date().toISOString().slice(0,10),localImport?false:gaps);}
function load(next,name,imported=false){
  const info=catalogInfo(next);
  if(!imported){siteModels=Object.keys(next.modelGuidance);renderLifecycle();}
  catalog=next;localImport=imported;
  $('source-name').textContent=(imported?t.localImport:'')+(info.version?t.release+info.version:t.preview)+' · '+name;
  $('source-detail').textContent=(info.sourceCommit?t.commit(info.sourceCommit):t.unversioned)+(imported?t.importedIdentity:'');
  $('metrics').replaceChildren(...[info.agents,info.entries,info.exact,info.models].map((count,i)=>{const x=element('div',undefined,'metric');x.append(element('strong',count),element('span',t.metrics[i],'muted'));return x;}));
  renderQuality();
  // A partial link means "any" for what it leaves out; without a link start from a task that has guidance.
  const linked=!imported&&Object.keys(allQuery).some(key=>new URLSearchParams(location.search).has(key));
  query=linked?{...allQuery,...queryFrom(location.search,next)}:defaultQuery(next,'feature-implementation');
  setInventory(imported?{}:inventoryFrom(location.search,next));
  if(!imported)showAgents(new URLSearchParams(location.search).get('view')==='agents');
  renderTask();renderInventory();
  $('content').hidden=false;$('error').hidden=true;
}
function fail(err){$('error').textContent=t.loadError+err.message+'. '+(catalog?t.keepsPrevious:t.openValid);$('error').hidden=false;}
function resetInventory(){page=1;changed(renderInventory);}
for(const id of Object.keys(allQuery))$(id).addEventListener('change',()=>{query={...query,[id]:$(id).value};changed(renderTask);});
$('task-results').addEventListener('click',event=>{
  const button=event.target.closest('button[data-query]');if(!button)return;
  query=queryFrom(button.dataset.query,catalog);changed(renderTask);$('task').focus();
});
$('agent').addEventListener('change',()=>{$('version').value='';resetInventory();});
for(const id of ['kind','version'])$(id).addEventListener('change',resetInventory);
$('search').addEventListener('input',resetInventory);
$('previous').addEventListener('click',()=>{page--;changed(renderInventory);});
$('next').addEventListener('click',()=>{page++;changed(renderInventory);});
for(const [tab,agents] of [['task-tab',false],['agent-tab',true]])$(tab).addEventListener('click',()=>changed(()=>showAgents(agents)));
$('catalog-file').addEventListener('change',async ev=>{
  const file=ev.target.files?.[0];if(!file)return;
  const sequence=++loadSequence;ev.target.value='';
  try{if(file.size>20*1024*1024)throw Error(t.tooLarge);const next=JSON.parse(await file.text());if(sequence===loadSequence)load(next,file.name,true);}catch(err){if(sequence===loadSequence)fail(err);}
});
(async()=>{const sequence=loadSequence;try{const response=await fetch(new URL('../api.json',import.meta.url));if(!response.ok)throw Error('HTTP '+response.status);const next=await response.json();if(sequence===loadSequence)load(next,t.bundled);}catch(err){if(sequence===loadSequence)fail(err);}})();

// Site knowledge is separate from imported catalogs. The bundled catalog only names the models to list.
(async()=>{try{const r=await fetch(new URL('../knowledge/lifecycle.json',import.meta.url));if(!r.ok)throw Error('Lifecycle unavailable');lifecycle=lifecycleProjection(await r.json(),{asOf:new Date().toISOString().slice(0,10)});renderLifecycle();}catch{}})();
(async()=>{try{const r=await fetch(new URL('../knowledge/guidance-gaps.json',import.meta.url));if(!r.ok)throw Error('Guidance gaps unavailable');const doc=await r.json();if(validateGaps(doc,{today:'9999-12-31'}).length)throw Error('Invalid guidance gaps');gaps=doc;}catch{gaps=null;}if(catalog)renderQuality();})();
