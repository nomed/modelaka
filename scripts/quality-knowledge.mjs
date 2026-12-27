#!/usr/bin/env node
import {readFileSync} from 'node:fs';
import {guidanceQuality} from '../knowledge/quality.mjs';

try {
 const args=process.argv.slice(2);
 if(args.length<1||args.length>3)throw Error('usage: node scripts/quality-knowledge.mjs YYYY-MM-DD [maxAgeDays] [guidance.json]');
 const [asOf,age='30',path]=args;
 const guidance=JSON.parse(readFileSync(path??new URL('../guidance.json',import.meta.url),'utf8'));
 console.log(JSON.stringify(guidanceQuality(guidance,{asOf,maxAgeDays:Number(age)}),null,2));
} catch(error) {
 console.error('FAIL: '+error.message);
 process.exitCode=1;
}
