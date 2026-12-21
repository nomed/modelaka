// Offline comparison only. One closed evaluation snapshot, common minor currency
// units and observation window. The caller validates provenance and acceptance.
// Each case has a terminal outcome and a complete list of sequential attempts.
export function profiles(query, offers, cohort, rows) {
  const requireValid = condition => {
    if (!condition) throw Error('Incomplete or inconsistent comparison');
  };
  const id = x => typeof x === 'string' && x.trim().length > 0;
  const amount = x => Number.isSafeInteger(x) && x >= 0;
  const fields = ['scope','snapshot','currency','window','rubric'];
  requireValid(fields.every(k => id(cohort[k])) && offers.length > 0);
  const cases = new Set(cohort.caseIds);
  requireValid(Array.isArray(cohort.caseIds) && cases.size > 0 &&
    cases.size === cohort.caseIds.length && cohort.caseIds.every(id));
  const outcomes = new Set(), attempts = new Set();
  requireValid(rows.length === cases.size * offers.length);
  requireValid(new Set(offers.map(o => o.workerId)).size === offers.length);
  return offers.map(offer => {
    const keys = ['workerId','model','harness','version','selector','provider'];
    requireValid(keys.every(k => id(offer[k])));
    const pending = new Set(cases);
    let successes = 0, regressions = 0, totalCost = 0, totalMs = 0, count = 0;
    for (const r of rows.filter(r => r.workerId === offer.workerId)) {
      requireValid(fields.every(k => cohort[k] === r[k]) &&
        keys.every(k => offer[k] === r[k]) &&
        r.task === query.task && r.complexity === query.complexity &&
        pending.delete(r.caseId) && id(r.outcomeId) && !outcomes.has(r.outcomeId));
      outcomes.add(r.outcomeId);
      requireValid(['accepted','failed','regressed'].includes(r.status) &&
        id(r.evidence) && Array.isArray(r.runs) && r.runs.length > 0);
      if (r.status === 'accepted') successes++;
      if (r.status === 'regressed') regressions++;
      for (const run of r.runs) {
        requireValid(id(run.id) && !attempts.has(run.id) &&
          amount(run.cost) && amount(run.ms) && run.ms > 0);
        attempts.add(run.id);
        count++;
        totalCost += run.cost;
        totalMs += run.ms;
      }
    }
    requireValid(!pending.size && amount(totalCost) && amount(totalMs));
    // Quality denominator is independent cases. Retries affect time and cost.
    return {...offer, attempts:cases.size, successes, regressions,
      runCount:count, retries:count-cases.size, totalCost, totalMs};
  });
}
