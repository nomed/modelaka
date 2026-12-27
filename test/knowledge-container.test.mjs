import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,mkdirSync,writeFileSync,chmodSync,utimesSync,existsSync,statSync,rmSync,readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {spawnSync} from 'node:child_process';
const script=resolve('scripts/run-knowledge-container.sh');
async function fixture(fn){
 const root=mkdtempSync(join(tmpdir(),'modelaka-container-entry-')),bin=join(root,'bin'),state=join(root,'state'),calls=join(root,'calls');
 mkdirSync(bin);mkdirSync(state,{mode:0o700});chmodSync(state,0o700);
 const date=join(bin,'date'),sh=join(bin,'sh');
 writeFileSync(date,'#!/bin/sh\necho "${FAKE_HOUR:-02}"\n');chmodSync(date,0o755);
 writeFileSync(sh,'#!/bin/sh\nprintf "%s\\n" "$*" >> "$CALLS"\nexit "${FAKE_SH_EXIT:-0}"\n');chmodSync(sh,0o755);
 const run=(args=[],env={})=>spawnSync('/bin/sh',[script,...args],{encoding:'utf8',env:{...process.env,PATH:bin+':'+process.env.PATH,MODELAKA_STATE_DIR:state,CALLS:calls,...env}});
 try{await fn({root,state,calls,run});}finally{rmSync(root,{recursive:true,force:true});}
}
test('hourly container entrypoint runs one ordinary cycle outside backup hour',{skip:process.platform!=='linux'},()=>fixture(async({state,calls,run})=>{
 const r=run();assert.equal(r.status,0,r.stderr);
 assert.match(readFileSync(calls,'utf8').trim(),/--directory .*state$/);
 assert.doesNotMatch(readFileSync(calls,'utf8'),/--backup/);
 assert.equal(statSync(state).mode&0o777,0o700);
}));
test('backup hour requests verified backup and prunes only files older than retention',{skip:process.platform!=='linux'},()=>fixture(async({state,calls,run})=>{
 const old=join(state,'backup-old.db'),fresh=join(state,'backup-fresh.db');
 writeFileSync(old,'old');writeFileSync(fresh,'fresh');
 const past=new Date(Date.now()-32*86400000);utimesSync(old,past,past);
 const r=run([],{FAKE_HOUR:'03',MODELAKA_BACKUP_RETENTION_DAYS:'30'});
 assert.equal(r.status,0,r.stderr);
 assert.match(readFileSync(calls,'utf8'),/--backup/);
 assert.equal(existsSync(old),false);assert.equal(existsSync(fresh),true);
}));
test('failed backup never prunes retained evidence',{skip:process.platform!=='linux'},()=>fixture(async({state,run})=>{
 const old=join(state,'backup-old.db');writeFileSync(old,'old');
 const past=new Date(Date.now()-32*86400000);utimesSync(old,past,past);
 const r=run(['--backup'],{FAKE_SH_EXIT:'1'});
 assert.equal(r.status,1);assert.equal(existsSync(old),true);
}));
test('invalid backup hour or retention fails closed',{skip:process.platform!=='linux'},()=>fixture(async({run})=>{
 assert.equal(run([],{MODELAKA_BACKUP_HOUR_UTC:'24'}).status,2);
 assert.equal(run([],{MODELAKA_BACKUP_RETENTION_DAYS:'2'}).status,2);
}));
test('chart defaults to suspended and requires immutable image and explicit storage',()=>{
 const values=readFileSync('deploy/kubernetes/modelaka/values.yaml','utf8');
 const cron=readFileSync('deploy/kubernetes/modelaka/templates/cronjob.yaml','utf8');
 const pvc=readFileSync('deploy/kubernetes/modelaka/templates/pvc.yaml','utf8');
 const net=readFileSync('deploy/kubernetes/modelaka/templates/networkpolicy.yaml','utf8');
 assert.match(values,/suspend: true/);assert.match(values,/concurrencyPolicy: Forbid/);
 assert.match(cron,/required "image\.digest must be an immutable sha256 digest/);
 assert.match(cron,/automountServiceAccountToken: false/);assert.match(cron,/readOnlyRootFilesystem: true/);
 assert.match(pvc,/required "storage\.storageClassName must name a Five-qualified/);
 assert.match(net,/ingress: \[\]/);assert.match(net,/port: 443/);
});
