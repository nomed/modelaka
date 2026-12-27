// Offline, explicitly supplied catalog and optional evidence projection JSON; no execution.
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {recommend} from '../knowledge/recommend.mjs';
const args=process.argv.slice(2);
if(![4,5].includes(args.length)){console.error('Usage: node scripts/recommend-knowledge.mjs api.json task complexity priority [options.json]');process.exitCode=2;}
else try{
 const bytes=readFileSync(args[0]),options=args[4]?JSON.parse(readFileSync(args[4],'utf8')):{};
 const result=recommend(JSON.parse(bytes),{task:args[1],complexity:args[2],priority:args[3]},options);
 console.log(JSON.stringify({inputSha256:createHash('sha256').update(bytes).digest('hex'),...result},null,2));
}catch{console.error('BLOCKED: recommendation query or input invalid');process.exitCode=1;}
