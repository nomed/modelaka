// Consumer example only. Supply a validated pinned catalog and trusted local inventory.
// No account discovery, admission, live execution or changes to router policy.
import { discover } from '../scripts/discover.mjs';

export function eligibleOffers(catalog, query, offers) {
  // Routing needs a classified task: discovery's 'all' would widen eligibility.
  for (const key of ['task', 'complexity', 'priority'])
    if (!query?.[key] || query[key] === 'all') throw Error('routing query needs an exact ' + key);
  const { candidates } = discover(catalog, query);
  return offers.filter(o => o.entitled === true &&
    candidates.some(c => c.canonicalModelId === o.model &&
      c.verifiedBindings.some(b => b.harness === o.harness &&
        b.harnessVersion === o.version && b.nativeModelId === o.selector)));
}

// Synthetic profiles for one comparable task cohort. Quality is the fraction
// of verified outcomes. Cost and elapsed time include failed attempts.
export function simulate(catalog, query, offers, input, router, objective) {
  // Trusted synthetic policy. Extra reserve applies per shared bucket to
  // routine work only. Two's own hard floor always remains in force.
  const reserve = input.complexReserve ?? {};
  const headroom = new Map();
  const metric = {
    capacity: p => -headroom.get(p.workerId),
    // Fixed demo scales: 10 cost units and 200 ms per verified outcome.
    balanced: p => 0.5 * (1 - p.successes / p.attempts)
      + 0.25 * p.totalCost / (p.totalCost + 10 * p.successes)
      + 0.25 * p.totalMs / (p.totalMs + 200 * p.successes),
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
  const order = [result.selectedWorkerId, ...result.alternatives].filter(id => {
    const worker = workers.find(w => w.id === id);
    const margins = worker.bucketIds.map(key => {
      const bucket = input.snapshot.buckets.find(b => b.id === key);
      const demand = input.request.demand.find(d => d.bucketId === key);
      const extra = Object.hasOwn(reserve, key) ? reserve[key] : 0;
      if (!Number.isFinite(extra) || extra < 0 || extra > bucket.limit) return NaN;
      const held = query.complexity === 'complex' ? 0 : extra;
      return (bucket.allocatable - demand.amount - held) / bucket.limit;
    });
    const margin = Math.min(...margins);
    if (!Number.isFinite(margin) || margin < 0) return false;
    headroom.set(id, margin);
    return true;
  });
  if (!order.length) return wait;
  order.sort((a,b) => score(a) - score(b));
  return { mode: 'SHADOW', decision: 'RECOMMEND', selectedWorkerId: order[0],
    objective, remainingFraction: headroom.get(order[0]), routerDefault: result.selectedWorkerId, alternatives: order.slice(1) };
}
