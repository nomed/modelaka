// Consumer example only. Supply a validated pinned catalog and trusted local inventory.
// No account discovery, admission, live execution or changes to router policy.
import { discover } from '../scripts/discover.mjs';

export function eligibleOffers(catalog, query, offers) {
  const { candidates } = discover(catalog, query);
  return offers.filter(o => o.entitled === true &&
    candidates.some(c => c.canonicalModelId === o.model &&
      c.verifiedBindings.some(b => b.harness === o.harness &&
        b.harnessVersion === o.version && b.nativeModelId === o.selector)));
}

// Synthetic profiles for one comparable task cohort. Quality is the fraction
// of verified outcomes. Cost and elapsed time include failed attempts.
export function simulate(catalog, query, offers, input, router, objective) {
  const metric = {
    quality: p => -p.successes / p.attempts,
    speed: p => p.totalMs / p.successes,
    efficiency: p => p.totalCost / p.successes
  };
  if (!Object.hasOwn(metric, objective)) throw Error('unknown objective');
  const valid = eligibleOffers(catalog, query, offers);
  const workers = input.workers.filter(w => {
    const rows = offers.filter(o => o.workerId === w.id);
    if (rows.length !== 1 || !valid.includes(rows[0])) return false;
    const p = rows[0];
    return p.model === w.model && p.provider === w.provider &&
      [p.attempts,p.successes,p.totalMs,p.totalCost].every(Number.isSafeInteger) &&
      p.attempts >= p.successes && p.successes > 0 && p.totalMs > 0 && p.totalCost >= 0;
  });
  const wait = { mode: 'SHADOW', decision: 'WAIT', selectedWorkerId: null };
  if (!workers.length) return wait;
  const result = router.planRoute({ ...input, workers });
  if (result.mode !== 'SHADOW' || result.decision !== 'RECOMMEND') return wait;
  // Compare only candidates already admitted to the offline shortlist.
  // Stable sort preserves router preference on ties.
  const score = id => metric[objective](valid.find(p => p.workerId === id));
  const order = [result.selectedWorkerId, ...result.alternatives];
  order.sort((a,b) => score(a) - score(b));
  return { mode: 'SHADOW', decision: 'RECOMMEND', selectedWorkerId: order[0],
    objective, routerDefault: result.selectedWorkerId, alternatives: order.slice(1) };
}
