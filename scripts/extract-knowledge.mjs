#!/usr/bin/env node
import {EvidenceArchive} from '../knowledge/archive.mjs';
import {DeltaJournal} from '../knowledge/delta.mjs';
import {ExtractionJournal} from '../knowledge/extract.mjs';
import {realpathSync,statSync} from 'node:fs';
import {relative,isAbsolute,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
const args=process.argv.slice(2);
if(args.length!==2||args[0]!=='--archive'){console.error('Usage: node scripts/extract-knowledge.mjs --archive /operator-owned/archive.db');process.exitCode=2;}
else{
 let archive;
 try{
  const path=realpathSync(args[1]),root=realpathSync(fileURLToPath(new URL('../',import.meta.url))),rel=relative(root,path);
  if(!statSync(path).isFile()||rel===''||(!rel.startsWith('..'+sep)&&rel!=='..'&&!isAbsolute(rel)))throw Error('Use an existing archive outside the repository');
  archive=new EvidenceArchive(path);archive.verify();
  const journal=new ExtractionJournal(archive,new DeltaJournal(archive)),results=[];
  for(const [source,scope] of [['models-dev','catalog'],['npm-agent-releases','codex-cli']])results.push({source,scope,...journal.process(source,scope,'live')});
  console.log(JSON.stringify({results},null,2));
 }catch{console.error('BLOCKED: extraction execution failed');process.exitCode=1;}finally{archive?.close();}
}
