import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {identityReview} from '../knowledge/identity.mjs';
const args=process.argv.slice(2);
if(args.length!==1){console.error('Usage: node scripts/identity-knowledge.mjs /path/to/reviewed/api.json');process.exitCode=2;}
else try{const bytes=readFileSync(args[0]);console.log(JSON.stringify({inputSha256:createHash('sha256').update(bytes).digest('hex'),...identityReview(JSON.parse(bytes))},null,2));}catch{console.error('BLOCKED: invalid identity review input');process.exitCode=1;}
