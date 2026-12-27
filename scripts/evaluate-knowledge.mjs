#!/usr/bin/env node
import {readFileSync} from 'node:fs';
import {evaluationSummary} from '../knowledge/evaluation.mjs';
try {
 const [path,min='5',...extra]=process.argv.slice(2);
 if(!path||extra.length)throw Error('usage: node scripts/evaluate-knowledge.mjs receipts.json [minReplicates]');
 console.log(JSON.stringify(evaluationSummary(JSON.parse(readFileSync(path,'utf8')),{minReplicates:Number(min)}),null,2));
} catch(error){console.error('FAIL: '+error.message);process.exitCode=1;}
