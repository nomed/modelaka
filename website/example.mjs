// Derived from the exact api.json Git blob in the published v0.3.0 source commit.
// It is a source projection, not a claim that the preview JSON is the released artifact.
import {readFileSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {isDeepStrictEqual} from 'node:util';
import {discover} from '../scripts/discover.mjs';
export const releaseSource={tag:'v0.3.0',commit:'c743f300c5782145f6729c531c4469ae24bcb546',blob:'4ffddb26ad833e83e5c4a8f781614ab8ff9394ba'};
export const query={task:'testing',complexity:'standard',priority:'balanced'};
export function projectExample(bytes){
 const hash=sourceBlob(bytes);
 if(hash!==releaseSource.blob)throw Error('Website example source changed; review and explicitly update release pin.');
 const data=discover(JSON.parse(bytes.toString('utf8')),query);
 if(!data.candidates.length)throw Error('Pinned example unexpectedly empty');
 return data;
}
const cli=process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url;
function loadProjection(){
 const value=JSON.parse(readFileSync(new URL('./example.generated.json',import.meta.url),'utf8'));
 if(JSON.stringify(value.source)!==JSON.stringify(releaseSource)||JSON.stringify(value.result.query)!==JSON.stringify(query))throw Error('Website example projection does not match release pin or query');
 return value;
}
export const projection=cli?null:loadProjection();
export const selectionExample=projection?.result;
export function sourceBlob(bytes){return createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');}
// Pinned source bytes: the given file, else the Git object of the pinned blob, else the working-tree
// api.json while it is still that blob. Returns null when none is available (e.g. a shallow clone).
export function pinnedSource(path){
 if(path)return readFileSync(path);
 try{return execFileSync('git',['cat-file','blob',releaseSource.blob],{cwd:new URL('..',import.meta.url),stdio:['ignore','pipe','ignore']});}catch{}
 try{const bytes=readFileSync(new URL('../api.json',import.meta.url));if(sourceBlob(bytes)===releaseSource.blob)return bytes;}catch{}
 return null;
}
// Compares parsed JSON, so line-ending conversion of the stored file does not matter.
export function reproduces(bytes){
 const expected=JSON.parse(readFileSync(new URL('./example.generated.json',import.meta.url),'utf8'));
 return isDeepStrictEqual(JSON.parse(JSON.stringify({source:releaseSource,result:projectExample(bytes)})),expected);
}
if(cli){
 const usage='Usage: node website/example.mjs <pinned-source-api.json> <output.json>\n       node website/example.mjs --check [pinned-source-api.json]';
 if(process.argv[2]==='--check'&&process.argv.length<=4){
  // Reproducibility check: the live discovery code must still reproduce the stored projection.
  try{
   const bytes=pinnedSource(process.argv[3]);
   if(!bytes){console.error('Pinned source blob '+releaseSource.blob+' not available; fetch full history or pass the pinned api.json.');process.exitCode=1;}
   else if(!reproduces(bytes)){console.error('Website example projection differs from current discovery output; review and regenerate explicitly.');process.exitCode=1;}
   else console.log('OK: website example reproduces from pinned source '+releaseSource.blob);
  }catch(error){console.error(error.message);process.exitCode=1;}
 }
 else if(process.argv.length!==4||process.argv[2].startsWith('-')){console.error(usage);process.exitCode=1;}
 else{const result=projectExample(readFileSync(process.argv[2]));writeFileSync(process.argv[3],JSON.stringify({source:releaseSource,result},null,2)+'\n');}
}
// Italian reader-facing translations of pinned original rationale; the original is always retained.
// A new pin requires reviewing these translations, not silently reusing them.
export const italianRationale={
 'google/gemini-4-hydrogen':'Da considerare per scrivere ed eseguire test mirati dopo lo sviluppo, con revisione indipendente degli errori.',
 'openai/gpt-6.2-sol':'Da considerare per attività di sviluppo che includono scrittura ed esecuzione dei test.'
};
