import {discover} from '../scripts/discover.mjs';
import {catalogInfo,inventory,versionsFor,evidenceUrl,inventoryPage} from './catalog.mjs';
const $=id=>document.getElementById(id);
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
    const a=element('a','Source '+(i+1));a.href=url;a.title=s;a.target='_blank';a.rel='noopener noreferrer';line.append(a);
  }
  if(line.childElementCount)parent.append(line);
}
function fact(parent,text,cls='muted'){parent.append(element('p',text,cls));}
function card(title,kind){
  const row=element('article',undefined,'result'),head=element('div',undefined,'result-head');
  head.append(element('h3',title));if(kind)head.append(element('span',kind,'kind '+kind));row.append(head);return row;
}
function renderTask(){
  if(!catalog)return;
  const query={task:$('task').value,complexity:$('complexity').value,priority:$('priority').value};
  $('task-definition').textContent=catalog.taskTypes[query.task]??'';
  const results=discover(catalog,query).candidates;
  $('task-count').textContent=results.length+' candidate'+(results.length===1?'':'s')+' · alphabetical order';
  const nodes=results.map(result=>{
    const row=card(result.canonicalModelId);
    fact(row,result.evidence.method+' · reviewed '+result.evidence.reviewedOn);
    for(const rec of result.recommendations){fact(row,rec.rationale,'detail');if(rec.reasoningEffort)fact(row,'Suggested reasoning effort: '+rec.reasoningEffort);}
    sources(row,result.evidence.sources);
    const binding=element('div',undefined,'binding');
    if(!result.verifiedBindings.length)fact(binding,'No active verified native binding in this catalog.','detail');
    else for(const b of result.verifiedBindings){fact(binding,b.harness+' · '+b.harnessVersion+(b.harnessVersion.includes('-')?' (prerelease)':'')+' · '+b.nativeModelId,'detail');fact(binding,'Verified '+b.verified.date+' · '+b.verified.method);sources(binding,b.sources);}
    fact(binding,localImport?'Verification claims are declared by the imported file, not authenticated here. Runtime availability is not checked.':'Runtime availability is not checked.');
    row.append(binding);return row;
  });
  $('task-results').replaceChildren(...(nodes.length?nodes:[element('p','No recommendation is recorded for this combination. This does not establish unsuitability.','note')]));
}
function renderVersions(){
  replaceOptions($('version'),[['','All versions'],['unscoped','Unscoped'],...versionsFor(catalog,$('agent').value).map(v=>[v,v+(v.includes('-')?' (prerelease)':'')])]);
}
function renderInventory(){
  if(!catalog)return;
  const agent=$('agent').value;
  const rows=inventory(catalog,{agent,version:$('version').value,kind:$('kind').value,search:$('search').value});
  const slice=inventoryPage(rows,page);page=slice.page;
  $('inventory-count').textContent=rows.length+' entries · '+rows.filter(x=>x.entry.kind==='exact'&&x.entry.verified).length+' verified exact'+(rows.length?' · showing '+slice.start+'–'+slice.end:'');
  $('pager').hidden=slice.pages===1;
  $('page-label').textContent='Page '+page+' of '+slice.pages;
  $('previous').disabled=page===1;$('next').disabled=page===slice.pages;
  const coverage=$('coverage');coverage.replaceChildren();coverage.hidden=!agent;
  if(agent){
    const rel=catalog.agents[agent].release;
    fact(coverage,'Latest stable: '+(rel?.latestVersion??'unknown')+' · checked '+(rel?.lastCheckedAt??'unknown'),'detail');
    fact(coverage,'Stable coverage: '+(rel?.coverage?.state??'unknown')+' · verified '+(rel?.coverage?.verified??'unknown')+' · completeness unknown','detail');
    if(rel?.releaseSource)sources(coverage,[rel.releaseSource]);
  }
  $('inventory-results').replaceChildren(...(slice.rows.length?slice.rows.map(({harness,entry:e})=>{
    const row=card(e.nativeModelId,e.kind);
    fact(row,harness+' · '+(e.harnessVersions.map(v=>v+(v.includes('-')?' (prerelease)':'')).join(', ')||'unscoped')+' · status: '+e.status);
    fact(row,'Canonical identity: '+(e.kind==='exact'&&e.verified?e.canonicalModelId:'unresolved'),'detail');
    fact(row,e.summary,'detail');
    fact(row,e.useWhen,'detail');
    fact(row,'Observed: '+(e.observed?e.observed.date+' · '+e.observed.method:'not recorded')+' | Verified: '+(e.verified?e.verified.date+' · '+e.verified.method:'not established'));
    sources(row,e.sources);return row;
  }):[element('p','No entries match these filters.','note')]));
}
function load(data,name,imported=false){
  const info=catalogInfo(data);
  catalog=data;localImport=imported;
  $('source-name').textContent=(imported?'Local import · ':'')+(info.version?'Release '+info.version+' · '+name:'Development preview · '+name);
  $('source-detail').textContent=(info.sourceCommit?'Declared source commit: '+info.sourceCommit+' · file digest not checked in browser':'Unversioned preview; not a pinned production release.')+(imported?' · Identity and evidence claims in this file are not authenticated.':'');
  $('metrics').replaceChildren(...[['Agents',info.agents],['Selectors',info.entries],['Verified exact',info.exact],['Guided models',info.models]].map(([label,count])=>{const x=element('div',undefined,'metric');x.append(element('strong',count),element('span',label,'muted'));return x;}));
  replaceOptions($('task'),Object.keys(data.taskTypes).sort().map(k=>[k,k.replaceAll('-',' ')]),'feature-implementation');
  replaceOptions($('agent'),[['','All agents'],...Object.keys(data.agents).sort().map(k=>[k,k])]);
  $('kind').value='';$('search').value='';page=1;renderVersions();renderTask();renderInventory();
  $('content').hidden=false;$('error').hidden=true;
}
function fail(err){$('error').textContent='Unable to load catalog: '+err.message+'. '+(catalog?'The previous catalog is still displayed.':'Open a valid api.json file or use the download link.');$('error').hidden=false;}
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
  try{if(file.size>20*1024*1024)throw Error('File exceeds the 20 MB limit');const data=JSON.parse(await file.text());if(sequence===loadSequence)load(data,file.name,true);}catch(err){if(sequence===loadSequence)fail(err);}
});
(async()=>{const sequence=loadSequence;try{const response=await fetch(new URL('../api.json',import.meta.url));if(!response.ok)throw Error('HTTP '+response.status);const data=await response.json();if(sequence===loadSequence)load(data,'bundled api.json');}catch(err){if(sequence===loadSequence)fail(err);}})();
