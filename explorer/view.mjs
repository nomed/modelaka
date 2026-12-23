// Pure HTML views shared by the website build and the browser, so both show the same thing.
import {stringsFor,taskLabel,valueLabel} from './strings.mjs';
export const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const e=escape;
export const complexities=['bounded','standard','complex'];
export const priorities=['quality','balanced','efficiency'];
export const sampleQuery={task:'testing',complexity:'standard',priority:'balanced'};
// Catalog text is published in English; mark it on pages in another language.
export const dataLang=locale=>locale==='en'?'':' lang="en"';

const option=(value,label,selected)=>'<option value="'+e(value)+'"'+(selected?' selected':'')+'>'+e(label)+'</option>';
const field=(label,id,options)=>'<label>'+e(label)+'<select id="'+id+'">'+options+'</select></label>';
const values=(t,items,selected)=>items.map(v=>option(v,valueLabel(t,v),v===selected)).join('');

// Keeps only the parameters that name something in this catalog.
export function queryFrom(search,catalog){
  const params=new URLSearchParams(search),query={},task=params.get('task'),complexity=params.get('complexity'),priority=params.get('priority');
  if(task!==null&&Object.hasOwn(catalog.taskTypes,task))query.task=task;
  if(complexities.includes(complexity))query.complexity=complexity;
  if(priorities.includes(priority))query.priority=priority;
  return query;
}
export const queryString=q=>'?'+new URLSearchParams({task:q.task,complexity:q.complexity,priority:q.priority});
export const queryLabel=(locale,q)=>{const t=stringsFor(locale);return [[t.task,taskLabel(t,q.task)],[t.complexity,valueLabel(t,q.complexity)],[t.priority,valueLabel(t,q.priority)]].map(([k,v])=>k+': '+v).join(' · ');};

export function sampleControls(locale,catalog,query=sampleQuery){
  const t=stringsFor(locale);
  return field(t.task,'sample-task',Object.keys(catalog.taskTypes).sort().map(id=>option(id,taskLabel(t,id),id===query.task)).join(''))
    +field(t.complexity,'sample-complexity',values(t,complexities,query.complexity))
    +field(t.priority,'sample-priority',values(t,priorities,query.priority));
}
export function sampleCandidates(locale,result){
  const t=stringsFor(locale),en=dataLang(locale);
  if(!result.candidates.length)return '<p class="empty">'+e(t.noCandidates)+'</p>';
  const date=day=>new Intl.DateTimeFormat(locale,{dateStyle:'medium',timeZone:'UTC'}).format(new Date(day+'T00:00:00Z'));
  return result.candidates.map(item=>'<article class="candidate"><h3>'+e(item.canonicalModelId)+'</h3>'
    +item.recommendations.map(r=>'<p'+en+'>'+e(r.rationale)+'</p>'+(r.reasoningEffort?'<p class="meta">'+e(t.effort+r.reasoningEffort)+'</p>':'')).join('')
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
    +'<nav class="tabs" aria-label="'+e(t.views)+'"><button id="task-tab" type="button" aria-pressed="true" aria-controls="task-panel">'+e(t.discovery)+'</button><button id="agent-tab" type="button" aria-pressed="false" aria-controls="agent-panel">'+e(t.inventory)+'</button></nav>'
    +'<section id="task-panel" aria-labelledby="task-tab"><h2>'+e(t.findTitle)+'</h2><div class="filters">'
    +field(t.task,'task','')+field(t.complexity,'complexity',values(t,complexities,'standard'))+field(t.priority,'priority',values(t,priorities,'balanced'))
    +'</div><p id="task-definition" class="muted"'+dataLang(locale)+'></p><p class="note">'+e(t.unranked)+'</p><p id="task-count" role="status" class="muted"></p><div id="task-results" class="results"></div></section>'
    +'<section id="agent-panel" aria-labelledby="agent-tab" hidden><h2>'+e(t.inspectTitle)+'</h2><div class="filters">'
    +field(t.agent,'agent','')+field(t.version,'version','')+field(t.identity,'kind',option('',t.allKinds,true)+values(t,['exact','alias','unknown']))
    +'<label>'+e(t.search)+'<input id="search" type="search" placeholder="'+e(t.searchHint)+'"></label></div>'
    +'<div id="coverage" class="note" hidden></div><p id="inventory-count" role="status" class="muted"></p><div id="inventory-results" class="results"></div>'
    +'<nav id="pager" class="pager" aria-label="'+e(t.pages)+'" hidden><button id="previous" type="button">'+e(t.previous)+'</button><span id="page-label" role="status"></span><button id="next" type="button">'+e(t.next)+'</button></nav></section></div>';
}
