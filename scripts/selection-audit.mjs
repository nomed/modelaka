// Run node scripts/selection-audit.mjs against the validated preview catalog.
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { discover } from './discover.mjs';

export function audit(catalog) {
  const cases = [];
  const review = [];
  for (const task of Object.keys(catalog.taskTypes).sort()) {
    for (const complexity of ['bounded', 'standard', 'complex']) {
      for (const priority of ['quality', 'balanced', 'efficiency']) {
        const query = { task, complexity, priority };
        const { candidates } = discover(catalog, query);
        const bound = candidates.filter(c => c.verifiedBindings.length);
        cases.push({ ...query, candidates: candidates.map(c => c.canonicalModelId),
          bound: bound.map(c => c.canonicalModelId) });
      }
    }
  }

  // Text overlap only. Never pass review leads to a router as bindings.
  const gaps = cases.filter(c => c.candidates.length && !c.bound.length);
  for (const [harness, agent] of Object.entries(catalog.agents)) {
    for (const row of agent.entries) {
      if (row.kind !== 'unknown' || row.status !== 'unknown' ||
          row.harnessVersions?.length !== 1 || row.verified) continue;
      const matches = gaps.filter(c => c.candidates.some(id =>
        id.slice(id.lastIndexOf('/') + 1) === row.nativeModelId));
      if (matches.length) review.push({ harness, version: row.harnessVersions[0],
        selector: row.nativeModelId, sources: row.sources, overlappingCases: matches.length });
    }
  }
  review.sort((a,b) => b.overlappingCases - a.overlappingCases);
  return { total: cases.length, noGuidance: cases.filter(c => !c.candidates.length).length,
    guidanceOnly: gaps.length, withBinding: cases.filter(c => c.bound.length).length,
    entitlementChecked: false, review, cases };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const catalog = JSON.parse(readFileSync(new URL('../api.json', import.meta.url), 'utf8'));
  console.log(JSON.stringify(audit(catalog), null, 2));
}
