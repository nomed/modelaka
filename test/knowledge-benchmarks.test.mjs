import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {benchmarkLeads,readBenchmarkLeads} from '../knowledge/benchmarks.mjs';
const date='2026-12-23T00:00:00.000Z';
const context={source:'models-dev',scope:'catalog',mode:'fixture',evidenceId:'e1',receiptId:'r1',observedAt:date};
const row={name:'ExampleBench',score:0,metric:'points',version:'1',source:'https://example.org/results'};
const catalog=benchmarks=>({models:{'lab/m':{id:'lab/m',benchmarks}},providers:{}});
test('source-reported zero score, exact pointer and original metric, no independent comparison',()=>{
 const r=benchmarkLeads(catalog([row]),context);
 assert.equal(r.records.length,1);const b=r.records[0];
 assert.equal(b.score,0);assert.equal(b.metric,'points');assert.equal(b.evidence.path,'/models/lab~1m/benchmarks/0');
 assert.equal(b.comparisonEligible,false);assert.equal(b.reviewState,'proposed');assert.equal(b.method,'upstream-reported');
});
test('different versions, variants and metrics stay separate; missing configuration remains unknown',()=>{
 const r=benchmarkLeads(catalog([row,{...row,version:'2',metric:'%',variant:'other'}, {name:'ExampleBench',score:50,metric:'%'}]),context);
 assert.equal(r.records.length,3);assert.equal(r.records[2].version,null);assert.equal(r.records[2].harness,null);
 assert.ok(r.records.every(b=>!b.comparisonEligible));
});
test('invalid scores and missing metric rejected, unsafe source URL not propagated',()=>{
 const r=benchmarkLeads(catalog([{...row,score:'90'}, {...row,metric:null}, {...row,source:'https://user:secret@example.org/'},{...row,source:'https://example.org/?token=secret'}]),context);
 assert.equal(r.issues.length,2);assert.equal(r.records.length,2);assert.ok(r.records.every(b=>b.reportedSource===null));
});
test('mode/source boundary and explicit cap; empty catalog result not a ranking',()=>{
 assert.throws(()=>benchmarkLeads(catalog([row]),{...context,source:'artificial-analysis'}),/context/);
 assert.throws(()=>benchmarkLeads(catalog([row,row]),context,{limit:1}),/limit/);
 assert.equal(benchmarkLeads(catalog([]),context).records.length,0);
});
test('read projection ignores failed or ambiguous receipts, isolates modes and reports backlog',()=>{
 const db=new DatabaseSync(':memory:');
 db.exec('CREATE TABLE attempts(id TEXT PRIMARY KEY,source TEXT,scope TEXT,mode TEXT,finished_at TEXT); CREATE TABLE delta_events(receipt_id TEXT PRIMARY KEY);');
 for(const [id,mode] of [['a','fixture'],['b','fixture'],['c','fixture'],['z','live']])db.prepare('INSERT INTO attempts VALUES(?,?,?,?,?)').run(id,'models-dev','catalog',mode,date);
 db.exec("INSERT INTO delta_events VALUES('a'),('b'),('z');");
 const events={a:{...context,receiptId:'a',kind:'baseline',finishedAt:date},b:{...context,receiptId:'b',kind:'failure',finishedAt:date},z:{...context,mode:'live',receiptId:'z',kind:'failure',finishedAt:date}};
 const archive={db,evidence(id){return id==='e1'?{source:'models-dev',scope:'catalog',rights:'attributed-snapshot',payload:Buffer.from(JSON.stringify(catalog([row])))}:null;},status(){return {freshness:'unknown'};}};
 const delta={event:id=>events[id]};
 try{
  const p=readBenchmarkLeads(archive,delta,{mode:'fixture',asOf:date});assert.equal(p.baseline.receiptId,'a');assert.equal(p.pendingDelta,1);assert.equal(p.records.length,1);
  assert.equal(readBenchmarkLeads(archive,delta,{mode:'live',asOf:date}).records.length,0);
  assert.equal(db.prepare('SELECT count(*) AS n FROM delta_events').get().n,3);
 }finally{db.close();}
});
