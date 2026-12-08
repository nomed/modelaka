#!/usr/bin/env node
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {readdirSync} from 'node:fs';
import {join} from 'node:path';
const root=fileURLToPath(new URL('../',import.meta.url));
const args=process.argv.slice(2);
if(args.some(a=>a!=='--offline')||args.length>1){console.error('usage: node scripts/release-check.mjs [--offline]');process.exit(2);}
if(Number(process.versions.node.split('.')[0])<22){console.error('Node.js 22+ required');process.exit(2);}
const offline=args.includes('--offline');
const tests=readdirSync(join(root,'test')).filter(x=>x.endsWith('.test.mjs')).sort().map(x=>'test/'+x);
const checks=[['unit-tests',['--test',...tests]],['schema',['scripts/validate.mjs']],['static-api',['scripts/build-api.mjs','--check']]];
if(!offline)checks.push(['upstream',['scripts/validate.mjs','--online']],['release-scan',['scripts/check-releases.mjs']]);
const results=[];
for(const [name,argv] of checks){
  console.log('\n=== '+name+' ===');
  const r=spawnSync(process.execPath,argv,{cwd:root,stdio:'inherit',timeout:180000});
  results.push({name,passed:r.status===0&&!r.error,exitCode:r.status});
}
const passed=results.every(r=>r.passed);
console.log(JSON.stringify({schemaVersion:1,mode:offline?'offline':'full',passed,releaseQualified:passed&&!offline,checks:results},null,2));
process.exitCode=passed?0:1;
