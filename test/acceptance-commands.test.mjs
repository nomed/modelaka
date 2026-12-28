// Runs the commands that the approved Atlas criteria name, as a user would, on the real catalog.
import test from 'node:test';
import assert from 'node:assert/strict';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {fileURLToPath} from 'node:url';
import {mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {complexities,priorities} from '../scripts/discover.mjs';
const root=fileURLToPath(new URL('../',import.meta.url));
const exec=promisify(execFile);
const run=async(...args)=>(await exec(process.execPath,args,{cwd:root,maxBuffer:64*1024*1024})).stdout;
const catalog=JSON.parse(readFileSync(join(root,'api.json'),'utf8'));
const today=new Date().toISOString().slice(0,10);
const combinations=Object.keys(catalog.taskTypes).flatMap(t=>complexities.flatMap(c=>priorities.map(p=>[t,c,p])));

test('INT-01 the search command returns only sourced and dated candidates for every combination',async()=>{
  assert.ok(combinations.length>0);
  const queue=[...combinations];let done=0,results=0;
  await Promise.all(Array.from({length:4},async()=>{
    for(let query;(query=queue.shift());){
      const out=JSON.parse(await run('scripts/find-models.mjs',...query)),name=query.join('/');
      assert.deepEqual(out.query,{task:query[0],complexity:query[1],priority:query[2]});
      assert.ok(Array.isArray(out.candidates),name);assert.equal(out.ranked,false,name);
      for(const c of out.candidates){
        assert.ok(c.evidence.sources.length>0,name+' '+c.canonicalModelId);
        for(const s of c.evidence.sources)assert.match(s,/^https:\/\//,name);
        assert.match(c.evidence.reviewedOn,/^\d{4}-\d{2}-\d{2}$/,name);
        assert.ok(c.recommendations.length>0,name);
        results+=c.recommendations.length;
      }
      done++;
    }
  }));
  assert.equal(done,combinations.length);
  // Every recommendation in the catalog is found exactly once, so an empty answer is a real gap.
  assert.equal(results,Object.values(catalog.modelGuidance).reduce((n,p)=>n+p.recommendations.length,0));
});

test('INT-02 the audit command names every combination and fills none',async()=>{
  const report=JSON.parse(await run('scripts/selection-audit.mjs'));
  const name=c=>[c.task,c.complexity,c.priority].join('/');
  assert.deepEqual(report.cases.map(name).sort(),combinations.map(c=>c.join('/')).sort());
  assert.equal(report.total,combinations.length);
  assert.equal(report.noGuidance+report.guidanceOnly+report.withBinding,report.total);
  const covered=new Set(Object.values(catalog.modelGuidance).flatMap(p=>p.recommendations.map(name)));
  for(const c of report.cases)assert.equal(c.candidates.length>0,covered.has(name(c)),name(c));
  assert.equal(report.noGuidance,combinations.length-covered.size);
});

test('API-03 the knowledge command gives the same bytes twice, verifies them and rejects an altered file',async()=>{
  const dir=mkdtempSync(join(tmpdir(),'modelaka-contract-')),file=join(dir,'knowledge.json');
  try{
    const build=()=>run('scripts/knowledge-contract.mjs','build','api.json',today);
    const [first,second]=await Promise.all([build(),build()]);
    assert.equal(first,second);
    writeFileSync(file,first);
    const {contract,schemaVersion,digest}=JSON.parse(first);
    assert.equal(await run('scripts/knowledge-contract.mjs','verify',file),`OK: ${contract} v${schemaVersion} ${digest}\n`);
    const altered=JSON.parse(first);altered.quality.totals.recommendations++;
    writeFileSync(file,JSON.stringify(altered));
    await assert.rejects(run('scripts/knowledge-contract.mjs','verify',file),e=>e.code===1&&/FAIL: .*digest/i.test(e.stderr));
  }finally{rmSync(dir,{recursive:true,force:true});}
});

test('COV-04 the quality command gives the same report twice',async()=>{
  const report=()=>run('scripts/quality-knowledge.mjs',today);
  const [first,second]=await Promise.all([report(),report()]);
  assert.equal(first,second);JSON.parse(first);
});
