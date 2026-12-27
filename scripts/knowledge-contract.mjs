#!/usr/bin/env node
import {readFileSync} from 'node:fs';
import {buildKnowledgeContract,verifyKnowledgeContract} from '../knowledge/contract.mjs';
try{
 const [mode,path,arg,...extra]=process.argv.slice(2);
 if(extra.length||!path)throw Error('usage: node scripts/knowledge-contract.mjs build api.json YYYY-MM-DD | verify knowledge.json');
 const read=p=>JSON.parse(readFileSync(p,'utf8'));
 if(mode==='build'&&arg){
  const lifecycle=JSON.parse(readFileSync(new URL('../knowledge/lifecycle.json',import.meta.url),'utf8'));
  process.stdout.write(JSON.stringify(buildKnowledgeContract(read(path),lifecycle,{asOf:arg}),null,2)+'\n');
 }else if(mode==='verify'&&!arg){
  const d=verifyKnowledgeContract(read(path));
  console.log('OK: '+d.contract+' v'+d.schemaVersion+' '+d.digest);
 }else throw Error('Invalid contract command');
}catch(e){console.error('FAIL: '+e.message);process.exitCode=1;}
