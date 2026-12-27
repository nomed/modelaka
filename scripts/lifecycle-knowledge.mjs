#!/usr/bin/env node
import {readFileSync} from 'node:fs';
import {lifecycleProjection} from '../knowledge/lifecycle.mjs';
try {
 const [asOf,...modelIds]=process.argv.slice(2);
 if(!asOf)throw Error('usage: node scripts/lifecycle-knowledge.mjs YYYY-MM-DD [anthropic/model-id ...]');
 const doc=JSON.parse(readFileSync(new URL('../knowledge/lifecycle.json',import.meta.url),'utf8'));
 console.log(JSON.stringify(lifecycleProjection(doc,{asOf,modelIds}),null,2));
} catch(error){console.error('FAIL: '+error.message);process.exitCode=1;}
