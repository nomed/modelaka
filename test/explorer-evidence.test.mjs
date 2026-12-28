import {guidanceQuality} from '../knowledge/quality.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {claimCoverage,claimEvidenceMarkup,sampleCandidates,lookup,qualityMarkup} from '../explorer/view.mjs';
const catalog=JSON.parse(readFileSync(new URL('../api.json',import.meta.url),'utf8'));
const rec=catalog.modelGuidance['anthropic/claude-opus-5-6'].recommendations[0];
test('individual source and limitations render in both locales',()=>{
 for(const locale of ['en','it']){
  const html=claimEvidenceMarkup(locale,rec);
  assert.match(html,/https:\/\/www.anthropic.com\//);
  assert.ok(html.includes(locale==='it'?'Limiti delle evidenze':'Evidence limitations'));
  assert.ok(html.includes(rec.evidence.limitations));
  if(locale==='it')assert.match(html,/lang="en"/);
 }
});
test('legacy guidance is labelled rather than upgraded',()=>{
 const legacy={...rec};delete legacy.evidence;
 assert.match(claimEvidenceMarkup('en',legacy),/individual attribution pending/);
 assert.match(claimEvidenceMarkup('it',legacy),/attribuzione individuale da completare/);
 assert.equal(claimCoverage('en',[rec,legacy]),'1 of 2 recommendations have individual source references');
});
test('evidence text is escaped and unsafe claim URLs never render',()=>{
 const html=claimEvidenceMarkup('en',{evidence:{source:'javascript:alert(1)',locator:'<script>bad</script>',limitations:'<img src=x>'}});
 assert.doesNotMatch(html,/href=|<script>|<img/);
 assert.match(html,/&lt;script&gt;/);
});
test('website sample preserves candidate names, rationales and explicit source links',()=>{
 const result=lookup(catalog,{task:'feature-implementation',complexity:'complex',priority:'quality'});
 for(const locale of ['en','it']){
  const html=sampleCandidates(locale,result);
  for(const item of result.candidates)assert.ok(html.includes(item.canonicalModelId));
  assert.ok(html.includes('https://www.anthropic.com/claude-opus-5-6-and-sonnet-5-6'));
 }
});

const {totals}=guidanceQuality({taskTypes:catalog.taskTypes,models:catalog.modelGuidance},{asOf:'2026-12-28'});
test('quality dashboard uses canonical counts in both locales',()=>{
 for(const locale of ['en','it']){
  const html=qualityMarkup(locale,catalog,'2026-12-28');
  assert.ok(html.includes(totals.claimLinked+'/'+totals.recommendations));assert.ok(html.includes(totals.coveredCells+'/'+totals.cells));
  assert.ok(html.includes(totals.emptyCells+(locale==='it'?' senza':' without')));
  assert.ok(html.includes(locale==='it'?'Qualità della conoscenza':'Knowledge quality'));
  assert.ok(html.includes('2026-12-28'));
 }
});
test('quality dashboard handles invalid dates and older catalogs without fabricating counts',()=>{
 assert.match(qualityMarkup('en',catalog,'2026-02-30'),/Quality report unavailable/);
 const legacy=structuredClone(catalog);
 for(const p of Object.values(legacy.modelGuidance))for(const r of p.recommendations)delete r.evidence;
 assert.ok(qualityMarkup('it',legacy,'2026-12-28').includes('>0/'+totals.recommendations+'<'));
});
