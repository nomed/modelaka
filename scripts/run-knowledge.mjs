#!/usr/bin/env node
import {EvidenceArchive} from '../knowledge/archive.mjs';
import {collectOne} from '../knowledge/collect.mjs';
import {DeltaJournal} from '../knowledge/delta.mjs';
import {ExtractionJournal} from '../knowledge/extract.mjs';
import {maintainOnce,MaintenanceJournal} from '../knowledge/maintenance.mjs';
import {realpathSync,statSync,existsSync,readFileSync} from 'node:fs';
import {resolve,relative,isAbsolute,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
const args=process.argv.slice(2);
if(![2,3].includes(args.length)||args[0]!=='--directory'||(args.length===3&&args[2]!=='--backup')){console.error('Usage: scripts/run-knowledge.sh --directory /operator-owned/directory [--backup]');process.exitCode=2;}
else{
 let archive;
 try{
  const dir=realpathSync(args[1]),root=realpathSync(fileURLToPath(new URL('../',import.meta.url))),rel=relative(root,dir);
  if(!statSync(dir).isDirectory()||(statSync(dir).mode&0o077)!==0||(process.getuid&&statSync(dir).uid!==process.getuid())||rel===''||(!rel.startsWith('..'+sep)&&rel!=='..'&&!isAbsolute(rel)))throw Error('Use directory outside repo');
  const buildRevision=resolve(root,'BUILD_REVISION');
  let revision;
  if(existsSync(buildRevision)){
   revision=readFileSync(buildRevision,'utf8').trim();
   if(!/^[a-f0-9]{40}$/.test(revision))throw Error('Invalid immutable image revision');
  }else{
   revision=execFileSync('git',['-C',root,'rev-parse','HEAD'],{encoding:'utf8'}).trim();
   if(execFileSync('git',['-C',root,'status','--porcelain','--untracked-files=normal'],{encoding:'utf8'}).trim())throw Error('Clean checkout required');
  }
  const dbPath=resolve(dir,'archive.db');
  if(existsSync(dbPath)&&realpathSync(dbPath)!==dbPath)throw Error('Archive symlink forbidden');
  archive=new EvidenceArchive(dbPath);
  const delta=new DeltaJournal(archive),extraction=new ExtractionJournal(archive,delta);
  const result=await maintainOnce({archive,delta,extraction,collect:(source,scope)=>collectOne(archive,source,scope),revision});
  // Snapshot after terminal run receipt; backup itself is not in the snapshot's receipts.
  let backup=null;
  if(args[2]==='--backup'&&result.receipt.state!=='failed'){
   let restored;
   try{
    const target=resolve(dir,'backup-'+result.receipt.id+'.db');archive.backup(target);
    restored=new EvidenceArchive(target);
    const counts=restored.verify();const receipt=new MaintenanceJournal(restored).receipt(result.receipt.id);
    if(JSON.stringify(counts)!==JSON.stringify(archive.counts())||JSON.stringify(receipt)!==JSON.stringify(result.receipt))throw Error('Backup mismatch');
    backup={verified:true,counts};
   }catch{backup={verified:false,error:'backup-verification-failed'};}finally{restored?.close();}
   new MaintenanceJournal(archive).backupResult(result.receipt.id,new Date().toISOString(),backup);
  }
  console.log(JSON.stringify({...result,backup},null,2));
  if(result.receipt.state!=='ok'||backup?.verified===false)process.exitCode=1;
 }catch{console.error('BLOCKED: maintenance or backup failed');process.exitCode=1;}finally{archive?.close();}
}
