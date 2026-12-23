#!/usr/bin/env node
import {EvidenceArchive} from '../knowledge/archive.mjs';
import {DeltaJournal} from '../knowledge/delta.mjs';
import {readBenchmarkLeads} from '../knowledge/benchmarks.mjs';
import {realpathSync,statSync} from 'node:fs';
import {relative,isAbsolute,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
const args=process.argv.slice(2);
if(![2,4].includes(args.length)||args[0]!=='--archive'||(args.length===4&&(args[2]!=='--model'||!args[3]))){console.error('Usage: node scripts/benchmarks-knowledge.mjs --archive /operator-owned/archive.db [--model lab/id]');process.exitCode=2;}
else{
 let archive;
 try{
  const path=realpathSync(args[1]),root=realpathSync(fileURLToPath(new URL('../',import.meta.url))),rel=relative(root,path);
  if(!statSync(path).isFile()||rel===''||(!rel.startsWith('..'+sep)&&rel!=='..'&&!isAbsolute(rel)))throw Error('Use an existing archive outside the repository');
  archive=new EvidenceArchive(path);archive.verify();
  const {records,issues,...status}=readBenchmarkLeads(archive,new DeltaJournal(archive));
  console.log(JSON.stringify({...status,summary:{records:records.length,models:new Set(records.map(r=>r.modelId)).size,issues:issues.length,comparisonEligible:0},...(args.length===4?{records:records.filter(r=>r.modelId===args[3])}:{})},null,2));
 }catch{console.error('BLOCKED: benchmark projection failed');process.exitCode=1;}finally{archive?.close();}
}
