#!/usr/bin/env node
import {readFileSync} from 'node:fs';
import {discover} from './discover.mjs';
try{
  const args=process.argv.slice(2);
  if(args.length!==3)throw Error('usage: node scripts/find-models.mjs <task|all> <complexity|all> <priority|all>');
  const catalog=JSON.parse(readFileSync(new URL('../api.json',import.meta.url),'utf8'));
  process.stdout.write(JSON.stringify(discover(catalog,{task:args[0],complexity:args[1],priority:args[2]}),null,2)+'\n');
}catch(e){console.error(e.message);process.exitCode=1;}
