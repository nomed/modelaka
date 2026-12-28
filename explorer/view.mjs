// Pure HTML views shared by the website build and the browser, so both show the same thing.
import {stringsFor,taskLabel,valueLabel} from './strings.mjs';
import {versionOptions,evidenceUrl} from './catalog.mjs';
import {guidanceQuality} from '../knowledge/quality.mjs';
import {guidanceCoverage} from '../knowledge/coverage.mjs';
import {discover,complexities,priorities} from '../scripts/discover.mjs';
export const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const e=escape;
export {complexities,priorities};
export const kinds=['exact','alias','unknown'];
export const allQuery={task:'all',complexity:'all',priority:'all'};
// First view of a catalog: the preferred task if it has guidance, otherwise every task, so it is never empty by choice.
export function defaultQuery(catalog,task){
  return Object.hasOwn(catalog.taskTypes,task)&&discover(catalog,{task}).candidates.length?{...allQuery,task}:allQuery;
}
// Catalog text is published in English; mark it on pages in another language.
export const dataLang=locale=>locale==='en'?'':' lang="en"';

const optionList=(items,selected)=>items.map(([value,label])=>'<option value="'+e(value)+'"'+(value===selected?' selected':'')+'>'+e(label)+'</option>').join('');
const field=(label,id,options)=>'<label>'+e(label)+'<select id="'+id+'">'+options+'</select></label>';
// Browser only. Keeps the option elements when just the counts change, so an open or focused select is not rebuilt.
export function setOptions(select,items,value){
  if(select.options.length===items.length&&items.every(([v],i)=>select.options[i].value===v))items.forEach(([,label],i)=>{if(select.options[i].textContent!==label)select.options[i].textContent=label;});
  else select.innerHTML=optionList(items,value);
  select.value=value;
}
// Each option carries the number of candidates it would show with the other two filters unchanged.
export function filterOptions(locale,catalog,query){
  const t=stringsFor(locale),values={task:Object.keys(catalog.taskTypes).sort(),complexity:complexities,priority:priorities};
  return Object.fromEntries(Object.entries(values).map(([key,ids])=>[key,['all',...ids].map(id=>[id,t.option(filterLabel(t,key,id),discover(catalog,{...query,[key]:id}).candidates.length)])]));
}
const filterLabel=(t,key,id)=>id==='all'?t.all:key==='task'?taskLabel(t,id):valueLabel(t,id);

// Discovery for people: an empty exact result becomes the guidance for the same task, marked as not matching every filter.
// discover() itself never widens a query.
export function lookup(catalog,query){
  const result=discover(catalog,query);
  if(result.candidates.length)return {...result,match:'exact'};
  const near=discover(catalog,{task:result.query.task});
  if(near.candidates.length)return {...near,query:result.query,match:'closest'};
  // 'empty': no task has guidance, so there is no wider filter to offer.
  return {...result,match:discover(catalog,allQuery).candidates.length?'none':'empty'};
}
export function resultCount(locale,result){
  const t=stringsFor(locale),n=result.candidates.length;
  return result.match==='closest'?t.nearby(n):t.candidates(n);
}
// Explains a result that is not an exact match and offers the filters that lead out of it (data-query).
export function notice(locale,result){
  if(result.match!=='closest'&&result.candidates.length)return '';
  const t=stringsFor(locale),{task,complexity,priority}=result.query,every=task==='all';
  const box=(text,label,query)=>'<div class="notice"><p>'+e(text)+'</p>'+(label?'<button type="button" data-query="'+e(queryString(query))+'">'+e(label)+'</button>':'')+'</div>';
  if(result.match==='closest')return box(every?t.closestAny:t.closestTask(taskLabel(t,task)),t.widen,{...allQuery,task});
  return every||result.match==='empty'?box(t.noGuidance):box(t.noTask(taskLabel(t,task)),t.showAllTasks,allQuery);
}

// Keeps only the parameters that name something in this catalog.
export function queryFrom(search,catalog){
  const params=new URLSearchParams(search),query={},task=params.get('task'),complexity=params.get('complexity'),priority=params.get('priority');
  if(task==='all'||(task!==null&&Object.hasOwn(catalog.taskTypes,task)))query.task=task;
  if(complexity==='all'||complexities.includes(complexity))query.complexity=complexity;
  if(priority==='all'||priorities.includes(priority))query.priority=priority;
  return query;
}
export const queryString=q=>'?'+new URLSearchParams({task:q.task,complexity:q.complexity,priority:q.priority});
export const queryLabel=(locale,q)=>{const t=stringsFor(locale);return ['task','complexity','priority'].map(key=>t[key]+': '+filterLabel(t,key,q[key])).join(' · ');};

// Inventory filters in the query string: view=agents, agent, version, kind, q, page. Unknown values are ignored.
export function inventoryFrom(search,catalog){
  const params=new URLSearchParams(search),pick=(name,known)=>known(params.get(name)??'')?params.get(name):'';
  const agent=pick('agent',id=>Object.hasOwn(catalog.agents,id)),page=params.get('page')??'';
  return {agent,version:pick('version',v=>versionOptions(catalog,agent).includes(v)),kind:pick('kind',k=>kinds.includes(k)),search:params.get('q')??'',page:/^[1-9]\d{0,5}$/.test(page)?Number(page):1};
}
// The query string for the current Explorer state. Parameters of other pages or tools are kept.
export function explorerSearch(current,{query,agents,inventory}){
  const params=new URLSearchParams(current),{agent,version,kind,search,page}=inventory;
  const own={...query,view:agents?'agents':'',agent,version,kind,q:search.trim(),page:page>1?page:''};
  for(const [name,value] of Object.entries(own))if(value)params.set(name,value);else params.delete(name);
  return '?'+params;
}

export function sampleControls(locale,catalog,query){
  const t=stringsFor(locale),options=filterOptions(locale,catalog,query);
  return field(t.task,'sample-task',optionList(options.task,query.task))
    +field(t.complexity,'sample-complexity',optionList(options.complexity,query.complexity))
    +field(t.priority,'sample-priority',optionList(options.priority,query.priority));
}
export function claimEvidenceMarkup(locale,r){
  const t=stringsFor(locale),en=dataLang(locale),ev=r.evidence;
  if(!ev)return '<p class="meta">'+e(t.profileEvidence)+'</p>';
  // The catalog has already passed catalogInfo; recheck URL at the rendering boundary.
  const url=evidenceUrl(ev.source,null,null);
  return '<div class="binding"><p class="meta">'+e(t.claimEvidence)+'</p>'
    +(url?'<p><a href="'+e(url)+'" rel="noopener noreferrer">'+e(t.claimEvidence)+'</a></p>':'')
    +'<p class="meta">'+e(t.claimLocator)+'</p><p'+en+'>'+e(ev.locator)+'</p>'
    +'<p class="meta">'+e(t.claimLimits)+'</p><p'+en+'>'+e(ev.limitations)+'</p></div>';
}
// gaps: the reviewed document, null when it could not be loaded, false to leave the section out.
// Every listed model without guidance is named, with the recorded reason or the statement that none is recorded.
export function coverageMarkup(locale,catalog,gaps){
  const t=stringsFor(locale),en=dataLang(locale);
  const unavailable='<p class="note">'+e(t.coverageUnavailable)+'</p>';
  if(gaps===false)return '';
  if(!gaps)return unavailable;
  let c;
  try{c=guidanceCoverage(catalog,gaps);}catch{return unavailable;}
  const reviewed=g=>{
    const url=g.source&&evidenceUrl(g.source,null,null);
    return '<p class="detail"'+en+'>'+e(g.note)+'</p><p class="muted">'+e(t.coverageReviewed)+': '+e(g.reviewedOn)+(url?' · <a href="'+e(url)+'" rel="noopener noreferrer">'+e(t.claimEvidence)+'</a>':'')+'</p>';
  };
  const card=(name,reason,body)=>'<article class="result"><h4>'+e(name)+'</h4><p>'+e(reason)+'</p>'+body+'</article>';
  const where=m=>'<p class="muted">'+e(t.coverageAgents)+': '+e(m.agents.join(', '))+'</p>';
  const missing=c.models.length+c.undeclared.length;
  return '<h3>'+e(t.coverageTitle)+'</h3><p class="muted">'+e(t.coverageCount(c.covered.length,missing))+'</p><details><summary>'+e(t.coverageShow)+'</summary><div class="results">'
    +c.undeclared.map(m=>card(m.modelId,t.coverageUndeclared,where(m))).join('')
    +c.models.map(m=>card(m.modelId,t.coverageReasons[m.reason],where(m)+reviewed(m))).join('')
    +c.changed.map(agent=>card(agent,t.coverageChanged,'')).join('')
    +c.agents.map(g=>card(g.agent,t.coverageAgent(g.entries,g.harnessVersion),reviewed(g))).join('')
    +'</div></details>';
}
export function qualityMarkup(locale,catalog,asOf,gaps=null){
  const t=stringsFor(locale);
  const title='<h2 id="quality-title">'+e(t.qualityTitle)+'</h2>';
  try{
    const q=guidanceQuality({taskTypes:catalog.taskTypes,models:catalog.modelGuidance},{asOf}),v=q.totals;
    const metric=(label,value)=>'<div class="metric"><strong>'+e(value)+'</strong><span class="muted">'+e(label)+'</span></div>';
    return title+'<p class="muted">'+e(t.qualityAsOf)+': <time datetime="'+e(asOf)+'">'+e(asOf)+'</time> · '+e(t.qualityWindow)+'</p>'
      +'<div class="metrics">'+metric(t.claimCount(v.claimLinked,v.recommendations),v.claimLinked+'/'+v.recommendations)
      +metric(t.qualityCovered(v.emptyCells),v.coveredCells+'/'+v.cells)+metric(t.qualityPending,v.profileOnly)+metric(t.qualityOverdue,v.overdueRecommendations)+'</div>'
      +'<p class="note">'+e(t.qualityNote)+'</p>'+coverageMarkup(locale,catalog,gaps);
  }catch{return title+'<p class="note">'+e(t.qualityUnavailable)+'</p>';}
}
// Keep each recommendation's effort attached to its own workload, including related results.
export function comparisonMarkup(locale,result){
  const t=stringsFor(locale),items=result.candidates;
  if(!items.length)return '';
  const row=item=>'<tr><th scope="row">'+e(item.canonicalModelId)+'</th><td>'+item.recommendations.map(r=>'<p>'+e(queryLabel(locale,r))+' · '+e(r.reasoningEffort??t.compareMissing)+'</p>').join('')+'</td><td>'+e(item.recommendations.filter(r=>r.evidence).length+'/'+item.recommendations.length)+'</td><td>'+e(item.verifiedBindings.length)+'</td></tr>';
  return '<h3>'+e(t.compareTitle)+'</h3><p class="note">'+e(t.compareNote)+' '+e(result.match==='exact'?t.compareExact:t.compareRelated)+'</p>'
    +'<div class="comparison-scroll" tabindex="0" role="region" aria-label="'+e(t.compareTitle)+'"><table class="comparison"><thead><tr>'+[t.compareModel,t.compareEffort,t.compareEvidence,t.compareBinding].map(x=>'<th scope="col">'+e(x)+'</th>').join('')+'</tr></thead><tbody>'+items.map(row).join('')+'</tbody></table></div><p class="muted">'+e(t.compareMeasurements)+'</p>';
}
// modelIds names models to list even when no claim is recorded for them.
export function lifecycleMarkup(locale,projection,modelIds=[]){
  const t=stringsFor(locale),title='<h2 id="lifecycle-title">'+e(t.lifecycleTitle)+'</h2>';
  if(!projection)return title+'<p class="note">'+e(t.lifecycleUnavailable)+'</p>';
  const labels={unknown:t.lifecycleUnknown,conflict:t.lifecycleConflict,'review-overdue':t.lifecycleOverdue,'vendor-reported':t.lifecycleReported};
  const fields=['releasedOn','status','retirementNotBefore','migrationTarget'];
  const text=(key,value)=>e((key==='status'?t.lifecycleValues[value]:null)??value??t.lifecycleUnknown);
  const link=c=>{
    const url=evidenceUrl(c.source,null,null);
    return url?' <a href="'+e(url)+'" rel="noopener noreferrer">'+e(t.claimEvidence)+'</a>':'';
  };
  const facts=m=>'<dl>'+fields.map((key,i)=>{
    const f=m.facts[key];let newer=f.value;// a later review with the same value confirms a claim, it does not replace it
    const earlier=m.history.filter(c=>c.predicate===key&&c.reviewedOn<f.reviewedOn).reverse().filter(c=>{const replaced=c.value!==newer;newer=c.value;return replaced;});
    return '<dt>'+e(t.lifecycleFields[i])+'</dt><dd>'+text(key,f.value)+' · '+e(labels[f.state])+(f.reviewedOn?' · '+e(f.reviewedOn):'')+f.evidence.map(link).join('')+'</dd>'
      +earlier.map(c=>'<dd class="muted">'+e(t.lifecycleEarlier)+': '+text(key,c.value)+' · '+e(c.reviewedOn)+link(c)+'</dd>').join('');
  }).join('')+'</dl>';
  const vendor=projection.scope.replace(/-api$/,'/');
  const known=new Map(projection.models.map(m=>[m.modelId,m])),ids=[...new Set([...known.keys(),...modelIds])].sort();
  return title+'<p class="note">'+e(t.lifecycleNote)+'</p><p class="muted">'+e(t.qualityAsOf)+': '+e(projection.asOf)+' · '+e(projection.scope)+'</p><div class="results">'
    +ids.map(id=>'<article class="result"><h3>'+e(id)+'</h3>'+(known.get(id)?.history.length?facts(known.get(id)):'<p class="detail">'+e(id.startsWith(vendor)?t.lifecycleNone:t.lifecycleOutside(projection.scope))+'</p>')+'</article>').join('')+'</div>';
}
export function claimCoverage(locale,recommendations){
  return stringsFor(locale).claimCount(recommendations.filter(r=>r.evidence).length,recommendations.length);
}
export function sampleCandidates(locale,result){
  const t=stringsFor(locale),en=dataLang(locale);
  const date=day=>new Intl.DateTimeFormat(locale,{dateStyle:'medium',timeZone:'UTC'}).format(new Date(day+'T00:00:00Z'));
  return notice(locale,result)+result.candidates.map(item=>'<article class="candidate"><h3>'+e(item.canonicalModelId)+'</h3>'
    +'<p class="meta">'+e(claimCoverage(locale,item.recommendations))+'</p>'+item.recommendations.map(r=>'<p class="meta">'+e(queryLabel(locale,r))+'</p><p'+en+'>'+e(r.rationale)+'</p>'+(r.reasoningEffort?'<p class="meta">'+e(t.effort+r.reasoningEffort)+'</p>':'')+claimEvidenceMarkup(locale,r)).join('')
    +'<p class="meta">'+e(valueLabel(t,item.evidence.method))+' · '+e(t.reviewed)+' <time datetime="'+e(item.evidence.reviewedOn)+'">'+e(date(item.evidence.reviewedOn))+'</time></p>'
    +'<ul class="evidence-links">'+item.evidence.sources.map((url,i)=>'<li><a href="'+e(url)+'">'+e(t.source(i+1))+'</a></li>').join('')+'</ul>'
    +'<div class="binding">'+(item.verifiedBindings.length?item.verifiedBindings.map(b=>'<p>'+e(b.harness+' · '+b.harnessVersion+(b.harnessVersion.includes('-')?t.prerelease:'')+' · '+b.nativeModelId)+'</p>').join(''):'<p>'+e(t.noBinding)+'</p>')+'<p>'+e(t.runtime)+'</p></div></article>').join('');
}

// The Explorer itself. The website build writes it into the page; the standalone page inserts it at load.
export function explorerMarkup(locale){
  const t=stringsFor(locale);
  return '<section class="source" aria-label="'+e(t.sourceLabel)+'"><div><p class="eyebrow">'+e(t.currentData)+'</p><p id="source-name" role="status">'+e(t.loading)+'</p><p id="source-detail" class="muted"></p></div>'
    +'<div class="source-actions"><a class="button" href="https://github.com/nomed/modelaka/releases">'+e(t.downloadRelease)+'</a><input id="catalog-file" class="visually-hidden" type="file" accept=".json,application/json"><label class="button" for="catalog-file">'+e(t.openFile)+'</label></div></section>'
    +'<noscript><p class="note">'+e(t.noscript)+' <a href="https://github.com/nomed/modelaka/releases">'+e(t.downloadRelease)+'</a></p></noscript><p id="error" class="error" role="alert" hidden></p>'
    +'<div id="content" hidden><section id="metrics" class="metrics" aria-label="'+e(t.counts)+'"></section>'
    +'<section id="knowledge-quality" aria-labelledby="quality-title"></section>'
    +'<details><summary>'+e(t.lifecycleTitle)+'</summary><section id="provider-lifecycle" aria-labelledby="lifecycle-title">'+lifecycleMarkup(locale,null)+'</section></details>'
    +'<nav class="tabs" aria-label="'+e(t.views)+'"><button id="task-tab" type="button" aria-pressed="true" aria-controls="task-panel">'+e(t.discovery)+'</button><button id="agent-tab" type="button" aria-pressed="false" aria-controls="agent-panel">'+e(t.inventory)+'</button></nav>'
    +'<section id="task-panel" aria-labelledby="task-tab"><h2>'+e(t.findTitle)+'</h2><div class="filters">'
    +field(t.task,'task','')+field(t.complexity,'complexity','')+field(t.priority,'priority','')
    +'</div><p id="task-definition" class="muted"'+dataLang(locale)+'></p><p class="note">'+e(t.unranked)+'</p><p id="task-count" role="status" class="muted"></p><section id="candidate-comparison"></section><div id="task-results" class="results"></div></section>'
    +'<section id="agent-panel" aria-labelledby="agent-tab" hidden><h2>'+e(t.inspectTitle)+'</h2><div class="filters">'
    +field(t.agent,'agent','')+field(t.version,'version','')+field(t.identity,'kind','')
    +'<label>'+e(t.search)+'<input id="search" type="search" placeholder="'+e(t.searchHint)+'"></label></div><p id="version-hint" class="muted">'+e(t.versionHint)+'</p>'
    +'<div id="coverage" class="note" hidden></div><p id="inventory-count" role="status" class="muted"></p><div id="inventory-results" class="results"></div>'
    +'<nav id="pager" class="pager" aria-label="'+e(t.pages)+'" hidden><button id="previous" type="button">'+e(t.previous)+'</button><span id="page-label" role="status"></span><button id="next" type="button">'+e(t.next)+'</button></nav></section></div>';
}
