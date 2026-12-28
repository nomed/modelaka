import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, mkdtempSync, rmSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { stageAtlasFeed, buildArtPreview } from '../scripts/build-art-preview.mjs';
const m=JSON.parse(readFileSync(new URL('../atlas/model.json',import.meta.url),'utf8'));
const fs=m.families.flatMap(f=>f.capabilities.flatMap(c=>c.features));
const ids=xs=>xs.map(x=>x.id);
const unique=xs=>assert.equal(new Set(xs).size,xs.length);
const bilingual=x=>assert.ok(x && typeof x.en==='string' && x.en.trim() && typeof x.it==='string' && x.it.trim());
const sha=x=>assert.match(x,/^[a-f0-9]{40}$/);
const https=x=>assert.match(x,/^https:\/\//);
test('Modelaka Atlas has one bilingual inventory and valid journey references',()=>{
  assert.equal(m.model,'atlas-ui-model-v1'); assert.equal(m.product.id,'modelaka');
  sha(m.source.revision); bilingual(m.product.name); bilingual(m.product.summary); bilingual(m.scope.note);
  unique(ids(m.families)); unique(ids(fs)); unique(ids(m.journey.steps));
  assert.ok(m.journey.steps.length>0&&m.journey.steps.length<=6);
  for(const f of m.families){bilingual(f.name); for(const c of f.capabilities)bilingual(c.name);}
  for(const s of m.journey.steps){bilingual(s.who);bilingual(s.title);assert.ok(s.domains.length);for(const d of s.domains)assert.ok(ids(m.families).includes(d));}
  for(const l of m.limits)bilingual(l);
});
test('criteria use the shared renderer text field, and evidence is traceable',()=>{
  for(const f of fs){
    bilingual(f.name);bilingual(f.limitations);bilingual(f.evidence.status);
    assert.ok(f.criteria.length,f.id);for(const c of f.criteria){bilingual(c.text);assert.ok(Array.isArray(c.evidence));}
    assert.ok(f.evidence.links.length,f.id);for(const l of f.evidence.links){assert.ok(l.label);https(l.url);}
    if(['implemented','integrated','qualified','released'].includes(f.state)){
      sha(f.evidence.revision);assert.ok(f.evidence.links.some(l=>l.url.includes('/blob/'+f.evidence.revision+'/')),f.id);
    }
    if(['qualified','released'].includes(f.state)){
      assert.equal(f.evidence.scope,'feature');assert.ok(f.criteria.every(c=>c.evidence.length),f.id);
    }
  }
});
test('source and published catalog have explicit stage evidence; unproven stages stay empty',()=>{
  const {source,published,qualified,deployed}=m.releases;
  assert.equal(source.revision,m.source.revision);sha(source.revision);https(source.url);
  assert.match(published.version,/^v\d+\.\d+\.\d+$/);sha(published.revision);https(published.url);
  assert.equal(published.version,'v0.4.0');
  assert.equal(published.revision,'e81c62340fd5127affdba87d6fe86957e207dcd4');
  assert.equal(published.date,'2026-12-28');
  assert.equal(published.url,'https://github.com/nomed/modelaka/releases/tag/v0.4.0');
  assert.equal(qualified,null);assert.equal(deployed,null);
  if(m.scope.status==='proposed')assert.ok(m.scope.note.en.includes('proposed'));
  if(m.scope.status==='accepted'){https(m.scope.approval.reference);assert.ok(m.scope.approval.date);assert.equal(m.scope.approval.denominator,fs.length);assert.ok(m.scope.previousId);}
  for(const day of m.progress.snapshots)assert.match(day.date,/^\d{4}-\d{2}-\d{2}$/);
});

test('ART preview staging requires the complete site and copies only the canonical feed unchanged',()=>{
  const out=mkdtempSync(join(tmpdir(),'modelaka-art-preview-'));
  try{
    assert.throws(()=>stageAtlasFeed(out),/Complete Website bundle required/);
    writeFileSync(join(out,'index.html'),'<!doctype html><title>Existing site</title>');
    const staged=stageAtlasFeed(out);
    const bytes=readFileSync(join(out,'feed/model.json'));
    assert.equal(staged.path,'feed/model.json');
    assert.equal(staged.scope,'accepted');
    assert.equal(staged.features,15);
    assert.equal(bytes.toString(),readFileSync(new URL('../atlas/model.json',import.meta.url),'utf8'));
    assert.throws(()=>stageAtlasFeed(out),/refusing to overwrite/);
    rmSync(join(out,'feed'),{recursive:true});
    const drifted=structuredClone(m);drifted.scope.approval.denominator=14;
    writeFileSync(join(out,'drifted.json'),JSON.stringify(drifted));
    assert.throws(()=>stageAtlasFeed(out,join(out,'drifted.json')),/Accepted denominator 14 differs from the 15/);
  }finally{rmSync(out,{recursive:true,force:true});}
});

test('accepted scope: 15 approved leaves, only the ten accepted ones released, history kept',()=>{
  assert.equal(m.scope.id,'modelaka-atlas-candidate-2026-12-27');assert.equal(fs.length,15);
  const n=s=>fs.filter(f=>f.state===s).length;
  // Each decision covers the listed leaves at one commit, on one CI run.
  const decisions=[
    {leaves:['ID-01','INT-01','EVD-01','EVD-03','API-01','API-02','API-03'],revision:'8b6548d1775ad4aa47d820bd4c9928152bbea7f4',run:'52229559866',receipt:'issues/10#issuecomment-8140036330',comment:'8140287300'},
    {leaves:['INT-02','COV-01'],revision:'e87d2d144e006a83a801b502cb5d3e65c0572f21',run:'52219615125',receipt:'issues/10#issuecomment-8138342859',comment:'8138356097'},
    {leaves:['EVD-02'],revision:'8b6548d1775ad4aa47d820bd4c9928152bbea7f4',run:'52229559866',receipt:'blob/fc261c341dcd66fbad64b01d0af3834b4183fcb7/docs/evidence/2026-12-28-archive-recovery-8b6548d.md',comment:'8140243450'},
  ];
  assert.equal(n('integrated'),4);assert.deepEqual(ids(fs.filter(f=>f.state==='released')).sort(),decisions.flatMap(d=>d.leaves).sort());assert.equal(n('unknown'),1);
  for(const s of ['implemented','qualified','missing','designed','approved-deviation'])assert.equal(n(s),0,s);
  const impl=['implemented','integrated','qualified','released'];
  assert.equal(fs.filter(f=>impl.includes(f.state)).length/fs.length,14/15);
  // The approved document owns the wording; the register repeats it exactly.
  const doc=readFileSync(new URL('../atlas/acceptance/modelaka-acceptance-criteria-2026-12-28.md',import.meta.url),'utf8');
  assert.match(doc,/^\*\*Status: APPROVED\*\*/m);
  const approved=new Map(doc.split(/^### /m).slice(1).map(p=>[p.match(/^\S+/)[0],{en:p.match(/^- \*\*Criterion \(EN\):\*\* (.+)$/m)[1],it:p.match(/^- \*\*Criterio \(IT\):\*\* (.+)$/m)[1]}]));
  assert.deepEqual([...approved.keys()].sort(),ids(fs).sort());
  for(const f of fs){
    assert.equal(f.criteria.length,1,f.id);assert.deepEqual(f.criteria[0].text,approved.get(f.id),f.id);
    if(f.state==='released'){
      // A CI run and the recorded acceptance decision; every cited file is at the accepted commit.
      const urls=f.criteria[0].evidence.map(l=>l.url),d=decisions.find(d=>d.leaves.includes(f.id));
      assert.equal(f.evidence.revision,d.revision,f.id);assert.ok(urls.some(u=>u.endsWith('/actions/runs/'+d.run)),f.id);assert.ok(urls.some(u=>u.endsWith('#issuecomment-'+d.comment)),f.id);
      assert.ok(urls.includes('https://github.com/nomed/modelaka/'+d.receipt),f.id);
      assert.ok(urls.includes(m.releases.published.url),f.id);
      assert.ok(urls.includes('https://github.com/nomed/modelaka/issues/10#issuecomment-8140699677'),f.id);
      assert.ok(f.evidence.links.every(l=>l.url.includes('/blob/'+f.evidence.revision+'/')),f.id);
    }else{assert.equal(f.evidence.revision,m.source.revision,f.id);assert.deepEqual(f.criteria[0].evidence,[],f.id);}
  }
  const h=JSON.parse(readFileSync(new URL('../atlas/history/model-modelaka-atlas-candidate-2026-12-25.json',import.meta.url),'utf8'));
  assert.equal(h.scope.id,m.scope.previousId);assert.equal(h.scope.status,'proposed');
  assert.equal(h.families.flatMap(f=>f.capabilities.flatMap(c=>c.features)).length,10);
});

test('a failed preview build leaves no partial output and never touches an existing directory',async()=>{
  const root=mkdtempSync(join(tmpdir(),'modelaka-preview-'));
  try{
    const outDir=join(root,'new'),missing=join(root,'missing.json');
    await assert.rejects(buildArtPreview({apiPath:missing,manifestPath:missing,outDir}),/incomplete output removed/);
    assert.equal(existsSync(outDir),false);
    const kept=join(root,'kept');mkdirSync(kept);writeFileSync(join(kept,'file.txt'),'keep');
    await assert.rejects(buildArtPreview({apiPath:missing,manifestPath:missing,outDir:kept}),/must be new/);
    assert.equal(readFileSync(join(kept,'file.txt'),'utf8'),'keep');
  }finally{rmSync(root,{recursive:true,force:true});}
});
