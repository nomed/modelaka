// Read-only identity review queue. Never creates or promotes bindings.
const cmp=(a,b)=>a<b?-1:a>b?1:0;
const version=/^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?(?:\+[0-9A-Za-z.-]+)?$/;
const methods=new Set(['provider-documentation','acp-probe-native-record']);
const validText=x=>typeof x==='string'&&x.length>0&&x.length<=512&&!/[\x00-\x1f\x7f]/.test(x);
export function identityReview(catalog){
 if(catalog?.schemaVersion!==1||!catalog.agents||!catalog.modelGuidance)throw Error('Invalid catalog');
 const guidance=Object.keys(catalog.modelGuidance).sort(cmp);
 const suffixes=new Map();
 for(const id of guidance){const suffix=id.slice(id.lastIndexOf('/')+1);if(!suffixes.has(suffix))suffixes.set(suffix,[]);suffixes.get(suffix).push(id);}
 const agents=[],queue=[];let total=0,exact=0,activeExact=0;
 for(const [harness,agent] of Object.entries(catalog.agents).sort(([a],[b])=>cmp(a,b))){
  if(!Array.isArray(agent.entries))throw Error('Invalid inventory');
  const latest=agent.release?.latestVersion??null;
  if(latest!==null&&!version.test(latest))throw Error('Invalid recorded release');
  const rows=agent.entries,scoped=rows.filter(r=>latest!==null&&r.harnessVersions?.length===1&&r.harnessVersions[0]===latest);
  const verified=rows.filter(r=>r.kind==='exact'&&r.verified&&methods.has(r.verified.method)&&r.harnessVersions?.length===1&&version.test(r.harnessVersions[0])&&validText(r.canonicalModelId)&&r.canonicalModelId.includes('/'));
  total+=rows.length;exact+=verified.length;activeExact+=verified.filter(r=>r.status==='active').length;
  agents.push({harness,recordedLatestVersion:latest,lastCheckedAt:agent.release?.lastCheckedAt??null,entries:rows.length,latestScoped:scoped.length,latestVerified:verified.filter(r=>r.harnessVersions[0]===latest).length,state:latest===null?'version-unknown':scoped.length===0?'inventory-missing':'inventory-present',releaseSource:agent.release?.releaseSource??null});
  if(latest!==null&&!scoped.length)queue.push({kind:'inventory-review',harness,version:latest,selector:null,reason:'no-version-scoped-inventory',sources:agent.release?.releaseSource?[agent.release.releaseSource]:[]});
  for(const r of rows){
   if(r.kind!=='unknown'||r.verified||!validText(r.nativeModelId))continue;
   const overlap=suffixes.get(r.nativeModelId)??[];
   if(!overlap.length)continue;
   const v=r.harnessVersions?.length===1?r.harnessVersions[0]:null;
   queue.push({kind:'identity-review',harness,version:v,selector:r.nativeModelId,scope:v===null?'unscoped':v===latest?'recorded-latest':'historical',reason:'literal-guidance-name-overlap-only',candidateCanonicalIds:overlap,sources:r.sources??[],identity:'unknown',eligible:false});
  }
 }
 return {version:1,catalogVersion:catalog.version??null,sourceCommit:catalog.sourceCommit??null,entitlementChecked:false,totalEntries:total,exactEntries:exact,activeExactEntries:activeExact,agents,queue};
}
// Structural readiness of a human-submitted review packet, not factual verification.
export function reviewPacket(packet,canonicalIds,inventory){
 const blockers=[];
 const p=packet??{};
 if(!validText(p.harness)||!validText(p.selector)||!version.test(p.version??''))blockers.push('exact-scope-required');
 const rows=inventory?.agents?.[p.harness]?.entries??[];
 if(rows.some(r=>r.nativeModelId===p.selector&&r.kind==='alias'))blockers.push('moving-alias');
 if(!rows.some(r=>r.nativeModelId===p.selector&&r.harnessVersions?.length===1&&r.harnessVersions[0]===p.version))blockers.push('scoped-row-missing');
 if(!(canonicalIds instanceof Set)||!canonicalIds.has(p.canonicalId))blockers.push('canonical-id-not-established');
 if(!methods.has(p.method))blockers.push('unsupported-method');
 const evidence=p.evidence;
 if(!evidence||!/^[a-f0-9]{64}$/.test(evidence.sha256??'')||!validText(evidence.locator)||!validText(evidence.source)||!validText(evidence.scopeStatement))blockers.push('pinned-evidence-required');
 if(p.method==='provider-documentation'&&p.explicitCorrespondence!==true)blockers.push('explicit-version-correspondence-required');
 if(p.method==='acp-probe-native-record'){
  if(!validText(p.priorApprovalReference)||!Number.isFinite(Date.parse(p.approvedAt))||!Number.isFinite(Date.parse(p.executedAt))||Date.parse(p.approvedAt)>=Date.parse(p.executedAt))blockers.push('prior-approval-required');
  if(p.isolationAttested!==true||p.noFallbackAttested!==true||p.nativeRecordAttested!==true||p.canonicalCorrespondenceAttested!==true)blockers.push('native-record-and-isolation-required');
 }
 return {state:blockers.length?'blocked':'ready-for-human-review',blockers,identityVerified:false,entitlementChecked:false,promotionAllowed:false};
}
