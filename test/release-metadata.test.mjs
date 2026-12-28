import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {coverage,validateReleaseMetadata} from '../scripts/release-metadata.mjs';
const release={latestVersion:'2.0.0',latestReleaseDate:'2026-12-01T00:00:00Z',lastCheckedAt:'2026-12-07',releaseSource:'https://github.com/example/example/releases/tag/v2.0.0'};
const row={harnessVersions:['1.0.0'],kind:'unknown',observed:null,verified:null};
test('documented version counts as catalog coverage without claiming observation or verification',()=>{const r=coverage([{...row,harnessVersions:['2.0.0']}],release);assert.equal(r.latestCatalogVersion,'2.0.0');assert.equal(r.coverage.documented,1);assert.equal(r.coverage.observed,0);assert.equal(r.coverage.verified,0);assert.equal(r.latestVerifiedVersion,null);assert.equal(r.coverage.complete,null);assert.equal(r.requiresInventoryReview,true);});
test('new release does not inherit old identity evidence',()=>{const r=coverage([{...row,kind:'exact',verified:{}}],release);assert.equal(r.latestVerifiedVersion,'1.0.0');assert.equal(r.coverage.state,'missing');assert.equal(r.coverage.verified,0);});
test('unknown latest release is not inferred from inventory',()=>{const r=coverage([row]);assert.equal(r.latestVersion,null);assert.equal(r.latestCatalogVersion,'1.0.0');assert.equal(r.coverage.state,'unknown');});
test('release metadata rejects future dates, prereleases and unknown fields',()=>{const make=r=>({schemaVersion:1,agents:{example:r}});assert.doesNotThrow(()=>validateReleaseMetadata(make(release),{today:'2026-12-07'}));for(const r of [{...release,latestVersion:'2.0.0-beta.1'},{...release,lastCheckedAt:'2026-12-08'},{...release,private:true},{...release,releaseSource:'http://github.com/a/b'}])assert.throws(()=>validateReleaseMetadata(make(r),{today:'2026-12-07'}));});
test('every agent in release-sources.json has a committed stable version, release date and check date',()=>{
  const read=p=>JSON.parse(readFileSync(new URL('../'+p,import.meta.url),'utf8'));
  const sources=Object.keys(read('release-sources.json')),{agents}=read('release-metadata.json');
  assert.ok(sources.length);
  for(const id of sources){
    assert.ok(agents[id],id);
    assert.match(agents[id].latestVersion,/^\d+\.\d+\.\d+$/,id);
    assert.ok(Number.isFinite(Date.parse(agents[id].latestReleaseDate)),id);
    assert.match(agents[id].lastCheckedAt,/^\d{4}-\d{2}-\d{2}$/,id);
  }
});
