#!/usr/bin/env node
import {EvidenceArchive} from '../knowledge/archive.mjs';
import {collectPilot} from '../knowledge/collect.mjs';
import {resolve,dirname,relative,isAbsolute} from 'node:path';
import {realpathSync,existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
const args=process.argv.slice(2);
if(args.length!==2||args[0]!=='--archive'){console.error('Usage: node scripts/collect-knowledge.mjs --archive /operator-owned/archive.db');process.exitCode=2;}
else{
 let archive;
 try{
  const path=resolve(args[1]),root=realpathSync(fileURLToPath(new URL('../',import.meta.url)));
  const parent=realpathSync(dirname(path)),actual=existsSync(path)?realpathSync(path):resolve(parent,path.split(/[\\/]/).at(-1));
  const rel=relative(root,actual);
  if(rel===''||(!rel.startsWith('..'+(process.platform==='win32'?'\\':'/'))&&rel!=='..'&&!isAbsolute(rel)))throw Error('Use an archive outside the repository');
  archive=new EvidenceArchive(actual);
  const results=await collectPilot(archive);
  console.log(JSON.stringify({results,counts:archive.verify()},null,2));
  if(results.some(r=>r.status.condition!=='ok'))process.exitCode=1;
 }catch{console.error('BLOCKED: archive or collection execution failed');process.exitCode=1;}finally{archive?.close();}
}
