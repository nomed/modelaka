import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {guidanceQuality} from '../knowledge/quality.mjs';
const doc=JSON.parse(readFileSync(new URL('../guidance.json',import.meta.url),'utf8'));
test('quality accounts for every recommendation and every query cell',()=>{
 const q=guidanceQuality(doc,{asOf:'2026-12-28'});
 assert.equal(q.totals.recommendations,Object.values(doc.models).reduce((n,p)=>n+p.recommendations.length,0));
 assert.equal(q.totals.claimLinked+q.totals.profileOnly,q.totals.recommendations);
 assert.equal(q.totals.coveredCells+q.totals.emptyCells,q.totals.cells);
 assert.equal(q.totals.singleCandidateCells+q.totals.multipleCandidateCells,q.totals.coveredCells);
 assert.equal(q.matrix.reduce((n,c)=>n+c.models.length,0),q.totals.recommendations);
 assert.equal(q.findings.filter(f=>f.reasons.includes('missing-claim-evidence')).length,q.totals.profileOnly);
 assert.equal(q.operationalValidationChecked,false);
 assert.equal(q.sourceReachabilityChecked,false);
 assert.equal(q.ranked,false);
});
test('review age is explicit and overdue never implies false or deleted',()=>{
 const q=guidanceQuality(doc,{asOf:'2027-03-01',maxAgeDays:30});
 assert.equal(q.totals.overdueRecommendations,q.totals.recommendations);
 assert.ok(q.findings.every(f=>f.reasons.includes('profile-review-overdue')));
 assert.equal(q.totals.coveredCells,guidanceQuality(doc,{asOf:'2026-12-28'}).totals.coveredCells);
});
test('invalid policy, future review dates and invalid evidence fail closed',()=>{
 for(const asOf of [undefined,'2026-02-30','2026-12-01'])assert.throws(()=>guidanceQuality(doc,{asOf}));
 assert.throws(()=>guidanceQuality(doc,{asOf:'2026-12-28',maxAgeDays:0}));
 const invalid=structuredClone(doc);
 invalid.models['anthropic/claude-opus-5-6'].recommendations[0].evidence.source='https://example.org/unreviewed';
 assert.throws(()=>guidanceQuality(invalid,{asOf:'2026-12-28'}),/invalid recommendation evidence/);
});
test('projection is deterministic under input key and recommendation order changes',()=>{
 const reordered={...doc,models:Object.fromEntries(Object.entries(doc.models).reverse().map(([id,p])=>[id,{...p,recommendations:[...p.recommendations].reverse()}]))};
 assert.deepEqual(guidanceQuality(reordered,{asOf:'2026-12-28'}),guidanceQuality(doc,{asOf:'2026-12-28'}));
});
