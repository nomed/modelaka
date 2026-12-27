// K12 v1: read-only, deterministic distribution of public reviewed knowledge.
// No live archive, account data, credentials or evaluation receipts are exported.
import {createHash} from 'node:crypto';
import {catalogInfo} from '../explorer/catalog.mjs';
import {guidanceQuality} from './quality.mjs';
import {lifecycleProjection} from './lifecycle.mjs';
const canonical=v=>Array.isArray(v)?v.map(canonical):v!==null&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,canonical(v[k])])):v;
export const knowledgeDigest=v=>createHash('sha256').update(JSON.stringify(canonical(v))).digest('hex');
export function buildKnowledgeContract(catalog,lifecycle,{asOf}={}){
 const info=catalogInfo(catalog);
 const quality=guidanceQuality({taskTypes:catalog.taskTypes,models:catalog.modelGuidance},{asOf});
 const life=lifecycleProjection(lifecycle,{asOf});
 const payload={contract:'modelaka-knowledge',schemaVersion:1,asOf,
  catalogIdentity:{version:info.version,sourceCommit:info.sourceCommit,digest:knowledgeDigest(catalog),stage:info.version?'release-labelled':'development-preview'},
  catalog:structuredClone(catalog),quality,lifecycle:life,
  boundaries:{sourceReachabilityChecked:false,releaseAuthenticityChecked:false,operationalValidationChecked:false,entitlementChecked:false,ranked:false,automaticExecutionEligible:false}};
 return {...payload,digest:knowledgeDigest(payload)};
}
export function verifyKnowledgeContract(doc){
 if(!doc||doc.contract!=='modelaka-knowledge'||doc.schemaVersion!==1)throw Error('Unsupported knowledge contract');
 const {digest,...payload}=doc;
 if(digest!==knowledgeDigest(payload))throw Error('Knowledge digest mismatch');
 // Recompute projections instead of trusting self-reported counts and eligibility.
 const claims=doc.lifecycle?.models?.flatMap(m=>m.history);
 if(!Array.isArray(claims))throw Error('Missing lifecycle history');
 const expected=buildKnowledgeContract(doc.catalog,{version:1,scope:doc.lifecycle.scope,claims},{asOf:doc.asOf});
 if(knowledgeDigest(doc)!==knowledgeDigest(expected))throw Error('Knowledge projection mismatch');
 return expected;
}
