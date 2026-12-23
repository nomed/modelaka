#!/usr/bin/env node
import {EvidenceArchive} from '../knowledge/archive.mjs';
import {DeltaJournal} from '../knowledge/delta.mjs';
import {ExtractionJournal} from '../knowledge/extract.mjs';
import {readProfiles} from '../knowledge/profiles.mjs';
import {realpathSync,statSync} from 'node:fs';
import {relative,isAbsolute,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
const args=process.argv.slice(2);
if(![2,4].includes(args.length)||args[0]!=='--archive'||(args.length===4&&(args[2]!=='--model'||!args[3]))){console.error('Usage: node scripts/profiles-knowledge.mjs --archive /operator-owned/archive.db [--model lab/id]');process.exitCode=2;}
else{
 let archive;
 try{
  const path=realpathSync(args[1]),root=realpathSync(fileURLToPath(new URL('../',import.meta.url))),rel=relative(root,path);
  if(!statSync(path).isFile()||rel===''||(!rel.startsWith('..'+sep)&&rel!=='..'&&!isAbsolute(rel)))throw Error('Use an existing archive outside the repository');
  archive=new EvidenceArchive(path);archive.verify();
  const extraction=new ExtractionJournal(archive,new DeltaJournal(archive));
  const {profiles,...status}=readProfiles(archive,extraction);
  const summary={sourcePresent:profiles.filter(p=>p.presence==='source-present').length,missingCandidates:profiles.filter(p=>p.presence==='missing-candidate').length,withProposals:profiles.filter(p=>p.fields.some(f=>f.state==='reported')).length,withCapabilityConflicts:profiles.filter(p=>Object.values(p.capabilities).some(c=>c.state==='conflict')).length};
  console.log(JSON.stringify({...status,summary,...(args.length===4?{profile:profiles.find(p=>p.canonicalModelId===args[3])??null}:{})},null,2));
 }catch{console.error('BLOCKED: profile projection failed');process.exitCode=1;}finally{archive?.close();}
}
