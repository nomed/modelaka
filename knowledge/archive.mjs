import {DatabaseSync} from 'node:sqlite';
import {createHash} from 'node:crypto';
import {readFileSync,existsSync} from 'node:fs';
import {resolve} from 'node:path';
import {canonicalIndex,providerStatusIndex,UPSTREAM_CATALOG_URL} from '../scripts/upstream.mjs';
import {releaseState} from '../scripts/check-releases.mjs';

const registry=JSON.parse(readFileSync(new URL('./sources.json',import.meta.url),'utf8'));
const packages=JSON.parse(readFileSync(new URL('../release-sources.json',import.meta.url),'utf8'));
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const hashJson=value=>sha(JSON.stringify(value));
const utc=s=>typeof s==='string'&&/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/.test(s)&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString()===s;
const errors=new Set(['network','timeout','http','invalid-payload','rights-blocked','interrupted']);
const modes=new Set(['fixture','offline-import','live']);
export const maxBytes=64*1024*1024;
export function policy(source,scope){
 const entry=registry.sources.find(x=>x.id===source);
 if(entry?.stage!=='existing-contract')throw Error('Source not enabled for offline pilot');
 if(source==='models-dev'&&scope==='catalog')return {uri:UPSTREAM_CATALOG_URL,parser:'models-dev/v1',rights:'attributed-snapshot',maxAgeHours:entry.maxAgeHours};
 if(source==='npm-agent-releases'&&scope==='codex-cli')return {uri:'https://registry.npmjs.org/'+encodeURIComponent(packages[scope].package),parser:'npm-release-facts/v1',rights:'facts-and-links',maxAgeHours:entry.maxAgeHours};
 throw Error('Scope not enabled for offline pilot');
}
const validEtag=s=>typeof s==='string'&&s.length<=256&&/^(?:W\/)?"[\x21\x23-\x7e]*"$/.test(s);
function prepare(input){
 const {id,source,scope,mode,startedAt,finishedAt,payload,error}=input;
 if(typeof id!=='string'||!/^[a-zA-Z0-9_-]{1,100}$/.test(id)||!modes.has(mode)||!utc(startedAt)||!utc(finishedAt)||finishedAt<startedAt)throw Error('Invalid receipt');
 const p=policy(source,scope);
 const base={id,source,scope,mode,startedAt,finishedAt,uri:p.uri,parser:p.parser,rights:p.rights};
 if(mode==='live'){
  const status=input.httpStatus??null;
  if(status!==null&&(!Number.isInteger(status)||status<100||status>599))throw Error('Invalid HTTP status');
  if(error===undefined&&status!==200)throw Error('Live payload requires HTTP 200');
  const etag=input.etag??null;
  if(etag!==null&&!validEtag(etag))throw Error('Invalid ETag');
  Object.assign(base,{httpStatus:status,etag:error===undefined?etag:null});
 }
 if(error!==undefined){
  if(payload!==undefined||!errors.has(error))throw Error('Invalid failure receipt');
  return {...base,outcome:'error',error,rawDigest:null,evidenceId:null,stored:null};
 }
 if(!(payload instanceof Uint8Array)||payload.length===0||payload.length>maxBytes)throw Error('Invalid payload');
 const raw=Buffer.from(payload),data=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(raw));let stored;
 if(source==='models-dev'){canonicalIndex(data);providerStatusIndex(data);stored=raw;}
 else{
  if(data.name!==packages[scope].package)throw Error('Package identity mismatch');
  const r=releaseState(data,[],finishedAt);
  stored=Buffer.from(JSON.stringify({package:data.name,latestVersion:r.latestVersion,latestReleaseDate:r.latestReleaseDate,prereleases:r.prereleases})+'\n');
 }
 const digest=sha(stored),evidenceId=hashJson([source,scope,p.parser,p.rights,digest]);
 return {...base,outcome:'success',error:null,rawDigest:sha(raw),evidenceId,digest,stored};
}
export class EvidenceArchive{
 constructor(path){
  this.db=new DatabaseSync(path);
  try{
   this.db.exec('PRAGMA foreign_keys=ON; PRAGMA busy_timeout=5000; PRAGMA journal_mode=WAL; PRAGMA synchronous=FULL;');
   const version=this.db.prepare('PRAGMA user_version').get().user_version;
   if(version!==0&&version!==1&&version!==2)throw Error('Unsupported archive schema');
   if(version===0)this.db.exec(`BEGIN IMMEDIATE; CREATE TABLE IF NOT EXISTS blobs(digest TEXT PRIMARY KEY, payload BLOB NOT NULL, bytes INTEGER NOT NULL CHECK(bytes>0)); CREATE TABLE IF NOT EXISTS evidence(id TEXT PRIMARY KEY, source TEXT NOT NULL, scope TEXT NOT NULL, uri TEXT NOT NULL, parser TEXT NOT NULL, rights TEXT NOT NULL, digest TEXT NOT NULL REFERENCES blobs(digest)); CREATE TABLE IF NOT EXISTS attempts(id TEXT PRIMARY KEY, source TEXT NOT NULL, scope TEXT NOT NULL, mode TEXT NOT NULL CHECK(mode IN ('fixture','offline-import')), started_at TEXT NOT NULL, finished_at TEXT NOT NULL, outcome TEXT NOT NULL CHECK(outcome IN ('success','error')), error TEXT, raw_digest TEXT, evidence_id TEXT REFERENCES evidence(id), fingerprint TEXT NOT NULL, CHECK((outcome='success' AND evidence_id IS NOT NULL AND raw_digest IS NOT NULL AND error IS NULL) OR (outcome='error' AND evidence_id IS NULL AND raw_digest IS NULL AND error IS NOT NULL))); CREATE INDEX IF NOT EXISTS attempts_scope ON attempts(source,scope,mode,finished_at,id); PRAGMA user_version=1; COMMIT;`);
   // Rebuild the v1 attempts CHECK constraint without rewriting old fingerprints.
   if(version<2){
    this.db.exec(`BEGIN IMMEDIATE;
      ALTER TABLE attempts RENAME TO attempts_v1;
      CREATE TABLE attempts(id TEXT PRIMARY KEY, source TEXT NOT NULL, scope TEXT NOT NULL, mode TEXT NOT NULL CHECK(mode IN ('fixture','offline-import','live')), started_at TEXT NOT NULL, finished_at TEXT NOT NULL, outcome TEXT NOT NULL CHECK(outcome IN ('success','error')), error TEXT, raw_digest TEXT, evidence_id TEXT REFERENCES evidence(id), fingerprint TEXT NOT NULL, http_status INTEGER, etag TEXT, previous_id TEXT REFERENCES attempts(id), CHECK((outcome='success' AND evidence_id IS NOT NULL AND raw_digest IS NOT NULL AND error IS NULL) OR (outcome='error' AND evidence_id IS NULL AND raw_digest IS NULL AND error IS NOT NULL)));
      INSERT INTO attempts(id,source,scope,mode,started_at,finished_at,outcome,error,raw_digest,evidence_id,fingerprint) SELECT id,source,scope,mode,started_at,finished_at,outcome,error,raw_digest,evidence_id,fingerprint FROM attempts_v1;
      DROP TABLE attempts_v1;
      CREATE INDEX attempts_scope ON attempts(source,scope,mode,finished_at,id);
      PRAGMA user_version=2; COMMIT;`);
   }
  }catch(e){this.db.close();throw e;}
 }
 close(){this.db.close();}
 validate(input){prepare(input);return true;}
 append(input){
  this.db.exec('BEGIN IMMEDIATE');
  try{
   const r=input.notModified===true?this.revalidate(input):prepare(input),{stored,...meta}=r,fingerprint=hashJson(meta);
   const prior=this.db.prepare('SELECT fingerprint FROM attempts WHERE id=?').get(r.id);
   if(prior){
    if(prior.fingerprint!==fingerprint)throw Error('Receipt ID conflict');
    this.db.exec('COMMIT');return {id:r.id,evidenceId:r.evidenceId,replayed:true};
   }
   if(stored){
    this.db.prepare('INSERT OR IGNORE INTO blobs VALUES (?,?,?)').run(r.digest,stored,stored.length);
    this.db.prepare('INSERT OR IGNORE INTO evidence VALUES (?,?,?,?,?,?,?)').run(r.evidenceId,r.source,r.scope,r.uri,r.parser,r.rights,r.digest);
   }
   this.db.prepare('INSERT INTO attempts(id,source,scope,mode,started_at,finished_at,outcome,error,raw_digest,evidence_id,fingerprint,http_status,etag,previous_id) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)').run(r.id,r.source,r.scope,r.mode,r.startedAt,r.finishedAt,r.outcome,r.error,r.rawDigest,r.evidenceId,fingerprint,r.httpStatus??null,r.etag??null,r.previousId??null);
   this.db.exec('COMMIT');return {id:r.id,evidenceId:r.evidenceId,replayed:false};
  }catch(e){this.db.exec('ROLLBACK');throw e;}
 }
 revalidate(input){
  const {id,source,scope,mode,startedAt,finishedAt,previousId,etag}=input,p=policy(source,scope);
  if(mode!=='live'||input.httpStatus!==304||input.payload!==undefined||input.error!==undefined||typeof id!=='string'||!/^[a-zA-Z0-9_-]{1,100}$/.test(id)||!utc(startedAt)||!utc(finishedAt)||finishedAt<startedAt||typeof previousId!=='string'||!validEtag(etag))throw Error('Invalid conditional receipt');
  const prior=this.db.prepare('SELECT * FROM attempts WHERE id=?').get(previousId);
  if(!prior||prior.source!==source||prior.scope!==scope||prior.mode!=='live'||prior.outcome!=='success'||prior.etag!==etag||prior.finished_at>startedAt)throw Error('Invalid conditional predecessor');
  const evidence=this.evidence(prior.evidence_id);
  if(!evidence||evidence.parser!==p.parser||evidence.rights!==p.rights||evidence.uri!==p.uri)throw Error('Conditional evidence incompatible');
  return {id,source,scope,mode,startedAt,finishedAt,uri:p.uri,parser:p.parser,rights:p.rights,httpStatus:304,etag,previousId,outcome:'success',error:null,rawDigest:prior.raw_digest,evidenceId:prior.evidence_id,stored:null};
 }
 history(source,scope,mode='offline-import'){
  policy(source,scope);if(!modes.has(mode))throw Error('Invalid mode');
  return this.db.prepare('SELECT id,source,scope,mode,started_at,finished_at,outcome,error,raw_digest,evidence_id,http_status,etag,previous_id FROM attempts WHERE source=? AND scope=? AND mode=? ORDER BY finished_at,id').all(source,scope,mode);
 }
 status(source,scope,asOf,mode='offline-import'){
  const p=policy(source,scope);if(!utc(asOf))throw Error('Invalid timestamp');
  const history=this.history(source,scope,mode).filter(x=>x.finished_at<=asOf);
  const lastAttempt=history.at(-1)??null,lastSuccess=history.filter(x=>x.outcome==='success').at(-1)??null;
  const ageHours=lastSuccess?(Date.parse(asOf)-Date.parse(lastSuccess.finished_at))/3600000:null;
  return {mode,lastAttempt,lastSuccess,ageHours,freshness:ageHours===null?'unknown':ageHours<=p.maxAgeHours?'fresh':'stale',condition:lastAttempt?.outcome==='error'?'error':lastAttempt?'ok':'unknown'};
 }
 evidence(id){
  const r=this.db.prepare('SELECT e.*,b.payload,b.bytes FROM evidence e JOIN blobs b ON e.digest=b.digest WHERE e.id=?').get(id);
  if(!r)return null;
  const payload=Buffer.from(r.payload);if(payload.length!==r.bytes||sha(payload)!==r.digest)throw Error('Evidence integrity failure');
  return {...r,payload};
 }
 latestSuccess(source,scope,mode='live'){policy(source,scope);if(!modes.has(mode))throw Error('Invalid mode');return this.db.prepare("SELECT id,etag,finished_at,evidence_id FROM attempts WHERE source=? AND scope=? AND mode=? AND outcome='success' ORDER BY finished_at DESC,id DESC LIMIT 1").get(source,scope,mode)??null;}
 counts(){return Object.fromEntries(['attempts','evidence','blobs'].map(t=>[t,this.db.prepare('SELECT count(*) AS n FROM '+t).get().n]));}
 verify(){
  if(this.db.prepare('PRAGMA integrity_check').all().some(r=>r.integrity_check!=='ok')||this.db.prepare('PRAGMA foreign_key_check').all().length)throw Error('Archive integrity failure');
  for(const r of this.db.prepare('SELECT digest,payload,bytes FROM blobs').iterate())if(r.payload.length!==r.bytes||sha(r.payload)!==r.digest)throw Error('Blob integrity failure');
  for(const r of this.db.prepare('SELECT * FROM evidence').iterate())if(hashJson([r.source,r.scope,r.parser,r.rights,r.digest])!==r.id)throw Error('Evidence identity failure');
  return this.counts();
 }
 backup(path){
  const target=resolve(path);if(existsSync(target))throw Error('Backup destination exists');
  this.verify();this.db.prepare('VACUUM INTO ?').run(target);return target;
 }
}
