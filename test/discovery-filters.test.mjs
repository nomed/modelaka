// The Explorer and the live sample must never end on an unexplained empty result.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {discover} from '../scripts/discover.mjs';
import {inventory,versionOptions} from '../explorer/catalog.mjs';
import {strings,taskLabel} from '../explorer/strings.mjs';
import {allQuery,complexities,priorities,defaultQuery,escape,explorerSearch,filterOptions,inventoryFrom,lookup,notice,queryFrom,queryLabel,queryString,resultCount,sampleCandidates} from '../explorer/view.mjs';
const catalog=JSON.parse(readFileSync(new URL('../api.json',import.meta.url),'utf8'));
const queries=c=>['all',...Object.keys(c.taskTypes)].flatMap(task=>['all',...complexities].flatMap(complexity=>['all',...priorities].map(priority=>({task,complexity,priority}))));
const withoutTask=task=>({...catalog,modelGuidance:Object.fromEntries(Object.entries(catalog.modelGuidance).map(([id,p])=>[id,{...p,recommendations:p.recommendations.filter(r=>r.task!==task)}]).filter(([,p])=>p.recommendations.length))});

test('every filter combination shows matching candidates or an explained way forward',()=>{
  // Second catalog: one task without any guidance, which today's data does not contain.
  for(const [data,seen] of [[catalog,new Set()],[withoutTask('testing'),new Set()]]){
    for(const query of queries(data)){
      const result=lookup(data,query),exact=discover(data,query);seen.add(result.match);
      assert.deepEqual(result.query,query);
      for(const lang of ['en','it']){
        const t=strings[lang],html=sampleCandidates(lang,result),name=lang+' '+JSON.stringify(query);
        assert.equal((html.match(/<article/g)??[]).length,result.candidates.length,name);
        for(const c of result.candidates)for(const r of c.recommendations)assert.ok(html.includes(escape(queryLabel(lang,r))),name);
        if(result.match==='exact'){
          assert.ok(exact.candidates.length,name);assert.deepEqual(result.candidates,exact.candidates);assert.equal(notice(lang,result),'');
          continue;
        }
        assert.equal(exact.candidates.length,0,name);
        const label=escape(taskLabel(t,query.task));
        if(result.match==='closest'){
          assert.ok(result.candidates.length);assert.ok(html.startsWith('<div class="notice">'),name);
          assert.ok(html.includes(query.task==='all'?escape(t.closestAny):label),name);assert.equal(resultCount(lang,result),t.nearby(result.candidates.length));
          if(query.task!=='all')assert.ok(result.candidates.every(c=>c.recommendations.every(r=>r.task===query.task)));
        }else assert.ok(html.includes(escape(t.noTask(taskLabel(t,query.task)))),name);
        // The offered button always leads to candidates.
        const next=queryFrom(html.match(/data-query="([^"]+)"/)[1].replaceAll('&amp;','&'),data);
        assert.equal(lookup(data,next).match,'exact',name);
      }
    }
    assert.deepEqual([...seen].sort(),data===catalog?['closest','exact']:['closest','exact','none']);
  }
  for(const query of [allQuery,{...allQuery,task:'testing'}]){
    const empty=notice('en',lookup({...catalog,modelGuidance:{}},query));
    assert.ok(empty.includes(strings.en.noGuidance));assert.ok(!empty.includes('<button'));
  }
});

test('option counts are the candidates each choice would show',()=>{
  for(const query of [allQuery,defaultQuery(catalog,'testing'),{task:'architecture',complexity:'standard',priority:'balanced'}]){
    const options=filterOptions('en',catalog,query);
    assert.deepEqual(options.task.map(([id])=>id),['all',...Object.keys(catalog.taskTypes).sort()]);
    for(const [key,items] of Object.entries(options))for(const [id,label] of items)assert.ok(label.endsWith(' ('+discover(catalog,{...query,[key]:id}).candidates.length+')'),label);
  }
  assert.equal(filterOptions('it',catalog,allQuery).priority[0][0],'all');assert.match(filterOptions('it',catalog,allQuery).priority[0][1],/^Tutte \(\d+\)$/);
});

test('default views show candidates on this data and on a catalog without the preferred task',()=>{
  for(const task of ['testing','feature-implementation']){
    assert.deepEqual(defaultQuery(catalog,task),{...allQuery,task});
    assert.equal(lookup(catalog,defaultQuery(catalog,task)).match,'exact');
    assert.deepEqual(defaultQuery(withoutTask(task),task),allQuery);
  }
  assert.deepEqual(defaultQuery(catalog,'absent'),allQuery);
});

test('"all" survives a round trip through the address',()=>{
  for(const query of queries(catalog))assert.deepEqual(queryFrom(queryString(query),catalog),query);
});

test('versions are offered for one agent at a time',()=>{
  assert.deepEqual(versionOptions(catalog),['unscoped']);
  for(const agent of Object.keys(catalog.agents))for(const version of versionOptions(catalog,agent))
    assert.ok(inventory(catalog,{agent,version}).length,agent+' '+version);
  assert.deepEqual(versionOptions({agents:{empty:{entries:[]}}},'empty'),[]);
});

test('inventory filters are kept in the address, validated and merged with the rest of the query',()=>{
  const [agent,version]=Object.keys(catalog.agents).flatMap(a=>versionOptions(catalog,a).filter(v=>v!=='unscoped').map(v=>[a,v]))[0];
  const state={agent,version,kind:'unknown',search:'gpt & co',page:2},query={task:'testing',complexity:'all',priority:'quality'};
  const address=explorerSearch('?utm=x&page=9',{query,agents:true,inventory:state});
  assert.deepEqual(inventoryFrom(address,catalog),state);assert.deepEqual(queryFrom(address,catalog),query);
  assert.equal(new URLSearchParams(address).get('utm'),'x');assert.equal(new URLSearchParams(address).get('view'),'agents');
  const none={agent:'',version:'',kind:'',search:'',page:1};
  assert.equal(explorerSearch(address,{query,agents:false,inventory:none}),'?utm=x&task=testing&complexity=all&priority=quality');
  assert.deepEqual(inventoryFrom('?agent=constructor&version='+version+'&kind=other&page=-1',catalog),none);
  assert.deepEqual(inventoryFrom('',catalog),none);
});
