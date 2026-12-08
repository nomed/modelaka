// Reviewed release evidence, never runtime account entitlement.
const record=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const fields=(x,keys)=>record(x)&&Object.keys(x).sort().join()===keys.sort().join();
const stable=x=>typeof x==='string'&&/^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/.test(x);
const day=x=>typeof x==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&Number.isFinite(Date.parse(x))&&new Date(x).toISOString().slice(0,10)===x;
const url=x=>{try{const u=new URL(x);return u.protocol==='https:'&&['github.com','registry.npmjs.org'].includes(u.hostname)&&!u.username&&!u.password&&!u.search&&!u.hash;}catch{return false;}};
const compare=(a,b)=>{const x=a.split('.').map(Number),y=b.split('.').map(Number);for(let i=0;i<3;i++)if(x[i]!==y[i])return x[i]-y[i];return 0;};
const newest=xs=>[...new Set(xs.filter(stable))].sort(compare).at(-1)??null;
export function validateReleaseMetadata(doc,{today=new Date().toISOString().slice(0,10)}={}){
  if(!fields(doc,['schemaVersion','agents'])||doc.schemaVersion!==1||!record(doc.agents))throw Error('invalid release metadata');
  for(const [id,r] of Object.entries(doc.agents)){
    if(!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id)||!fields(r,['latestVersion','latestReleaseDate','lastCheckedAt','releaseSource'])||!stable(r.latestVersion)||!day(r.lastCheckedAt)||r.lastCheckedAt>today||typeof r.latestReleaseDate!=='string'||!Number.isFinite(Date.parse(r.latestReleaseDate))||!day(r.latestReleaseDate.slice(0,10))||r.latestReleaseDate.slice(0,10)>r.lastCheckedAt||!url(r.releaseSource))throw Error('invalid reviewed release evidence');
  }
  return doc;
}
export function coverage(entries,release=null){
  const versions=entries.flatMap(e=>e.harnessVersions??[]);
  const latestCatalogVersion=newest(versions);
  const latestVerifiedVersion=newest(entries.filter(e=>e.kind==='exact'&&e.verified).flatMap(e=>e.harnessVersions??[]));
  const scoped=release?entries.filter(e=>e.harnessVersions?.includes(release.latestVersion)):[];
  return {latestVersion:release?.latestVersion??null,latestReleaseDate:release?.latestReleaseDate??null,lastCheckedAt:release?.lastCheckedAt??null,releaseSource:release?.releaseSource??null,latestCatalogVersion,latestVerifiedVersion,coverage:{state:!release?'unknown':scoped.length?'partial':'missing',documented:release?scoped.length:null,observed:release?scoped.filter(e=>e.observed).length:null,verified:release?scoped.filter(e=>e.kind==='exact'&&e.verified).length:null,complete:null},requiresInventoryReview:release?true:null};
}
