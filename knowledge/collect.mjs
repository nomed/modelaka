// Explicit one-shot collection. No scheduler, credentials, inference or Git writes.
import {randomUUID} from 'node:crypto';
import {policy,maxBytes} from './archive.mjs';
const targets=[['models-dev','catalog'],['npm-agent-releases','codex-cli']];
const validEtag=s=>typeof s==='string'&&s.length<=256&&/^(?:W\/)?"[\x21\x23-\x7e]*"$/.test(s);
const errorClass=e=>e?.name==='TimeoutError'||e?.name==='AbortError'?'timeout':'network';
async function boundedBody(response,limit){
 const length=response.headers.get('content-length');
 if(length!==null&&Number(length)>limit)throw Error('payload limit');
 if(!response.body)throw Error('empty response');
 const reader=response.body.getReader(),chunks=[];let total=0;
 try{for(;;){const {done,value}=await reader.read();if(done)break;total+=value.byteLength;if(total>limit){await reader.cancel();throw Error('payload limit');}chunks.push(Buffer.from(value));}}
 finally{reader.releaseLock();}
 if(total===0)throw Error('empty response');return Buffer.concat(chunks,total);
}
export async function collectOne(archive,source,scope,{fetchImpl=fetch,now=()=>new Date().toISOString(),id=randomUUID(),timeoutMs=20000,limit=maxBytes}={}){
 const p=policy(source,scope);if(!Number.isInteger(timeoutMs)||timeoutMs<1||timeoutMs>120000||!Number.isInteger(limit)||limit<1||limit>maxBytes)throw Error('Invalid acquisition bounds');
 const startedAt=now(),base={id,source,scope,mode:'live',startedAt};
 const previous=archive.latestSuccess(source,scope);
 const conditional=previous?.etag&&previous.finished_at<=startedAt?previous:null;
 const headers={accept:'application/json','user-agent':'modelaka-knowledge-pilot/1'};
 if(conditional)headers['if-none-match']=conditional.etag;
 const failed=(error,httpStatus=null)=>archive.append({...base,finishedAt:now(),httpStatus,error});
 const signal=AbortSignal.timeout(timeoutMs);
 let response;
 try{response=await fetchImpl(p.uri,{headers,signal,redirect:'error'});}catch(e){return failed(errorClass(e));}
 if(response.status===304){
  if(!conditional)return failed('invalid-payload',304);
  const etag=response.headers.get('etag');
  // If-None-Match uses weak comparison: W/"x" and "x" identify the same
  // opaque validator. Keep the original sent validator for archive lineage.
  const weakMatch=etag===null||(validEtag(etag)&&validEtag(conditional.etag)&&etag.replace(/^W\//,'')===conditional.etag.replace(/^W\//,''));
  if(weakMatch){
   // Archive checks lineage and stored bytes. Storage errors propagate.
   return archive.append({...base,finishedAt:now(),httpStatus:304,etag:conditional.etag,previousId:conditional.id,notModified:true});
  }
  // An incompatible response validator cannot refresh prior evidence.
  // One bounded unconditional recovery request may supply actual fresh bytes.
  const retryHeaders={accept:headers.accept,'user-agent':headers['user-agent'],'cache-control':'no-cache'};
  try{response=await fetchImpl(p.uri,{headers:retryHeaders,signal,redirect:'error'});}catch(e){return failed(errorClass(e));}
  if(response.status===304)return failed('invalid-payload',304);
 }
 if(response.status!==200){await response.body?.cancel().catch(()=>{});return failed('http',response.status);}
 const media=response.headers.get('content-type')?.split(';')[0].trim().toLowerCase();
 if(media!=='application/json'&&!media?.endsWith('+json')){await response.body?.cancel().catch(()=>{});return failed('invalid-payload',200);}
 let payload;
 try{payload=await boundedBody(response,limit);}catch(e){return failed(e?.name==='TimeoutError'||e?.name==='AbortError'?'timeout':'invalid-payload',200);}
 const tag=response.headers.get('etag');
 // Validate content before writing, so I/O errors cannot be mistaken for bad source data.
 const input={...base,finishedAt:now(),httpStatus:200,etag:validEtag(tag)?tag:null,payload};
 try{archive.validate(input);}catch{return failed('invalid-payload',200);}
 return archive.append(input);
}
export async function collectPilot(archive,options={}){
 const results=[];
 for(const [source,scope] of targets){const receipt=await collectOne(archive,source,scope,options);results.push({source,scope,receipt,status:archive.status(source,scope,(options.now??(()=>new Date().toISOString()))(),'live')});}
 return results;
}
