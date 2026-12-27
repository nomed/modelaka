#!/usr/bin/env node
import {readFileSync} from 'node:fs';
import {compareCandidates} from '../knowledge/compare.mjs';
try {
 const [path,task,complexity,priority,asOf,...extra]=process.argv.slice(2);
 if(!asOf||extra.length)throw Error('usage: node scripts/compare-knowledge.mjs api.json task complexity priority YYYY-MM-DD');
 const catalog=JSON.parse(readFileSync(path,'utf8'));
 console.log(JSON.stringify(compareCandidates(catalog,{task,complexity,priority},{asOf}),null,2));
} catch(error){console.error('FAIL: '+error.message);process.exitCode=1;}
