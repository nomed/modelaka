// Task suitability is editorial guidance, not an identity or benchmark.
const record = x => x !== null && typeof x === 'object' && !Array.isArray(x);
const fields = (x, names) => record(x) && Object.keys(x).sort().join() === [...names].sort().join();
const plain = (x, max) => typeof x === 'string' && x.trim().length > 0 && x.length <= max && !/[\u0000-\u001f\u007f]/.test(x);
const slug = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const canonical = /^[a-z0-9-]+\/[A-Za-z0-9._-]+$/;
const privatePattern = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}|\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b|\b(?:ghp_|github_pat_|sk-ant-|sk-proj-)[A-Za-z0-9_-]+/i;
const validDate = (x,today) => typeof x === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(x) && !Number.isNaN(Date.parse(x)) && new Date(x).toISOString().slice(0,10) === x && x <= today;
const source = x => {
  if (!plain(x, 2048) || /\s/.test(x)) return false;
  try {
    const u = new URL(x);
    return u.protocol === 'https:' && !u.username && !u.password && !u.search &&
      !['localhost','127.0.0.1','[::1]'].includes(u.hostname) && !privatePattern.test(decodeURIComponent(x));
  } catch { return false; }
};
export function validateGuidance(doc, {today = new Date().toISOString().slice(0,10)} = {}) {
  const errors = [];
  if (!fields(doc,['taskTypes','models']) || !record(doc.taskTypes) || !record(doc.models)) return ['guidance: invalid top-level fields'];
  if (!Object.keys(doc.taskTypes).length) errors.push('guidance: taskTypes must not be empty');
  for (const [task,description] of Object.entries(doc.taskTypes)) {
    if (!slug.test(task) || !plain(description,280) || privatePattern.test(description)) errors.push('guidance: invalid task definition');
  }
  for (const [id,p] of Object.entries(doc.models)) {
    if (!canonical.test(id) || privatePattern.test(id)) errors.push('guidance: invalid canonical model ID');
    if (!fields(p,['method','reviewedOn','sources','recommendations'])) { errors.push('guidance: invalid model profile fields'); continue; }
    if (p.method !== 'vendor-guidance') errors.push('guidance: invalid evidence method');
    if (!validDate(p.reviewedOn,today)) errors.push('guidance: invalid review date');
    if (!Array.isArray(p.sources) || !p.sources.length || !p.sources.every(source) || new Set(p.sources).size !== p.sources.length) errors.push('guidance: invalid sources');
    if (!Array.isArray(p.recommendations) || !p.recommendations.length) { errors.push('guidance: missing recommendations'); continue; }
    const seen = new Set();
    for (const r of p.recommendations) {
      if (!(fields(r,['task','complexity','priority','reasoningEffort','rationale']) || fields(r,['task','complexity','priority','reasoningEffort','rationale','evidence']))) { errors.push('guidance: invalid recommendation fields'); continue; }
      if (typeof r.task !== 'string' || !Object.hasOwn(doc.taskTypes,r.task)) errors.push('guidance: unknown task');
      if (!['bounded','standard','complex'].includes(r.complexity)) errors.push('guidance: invalid complexity');
      if (!['quality','balanced','efficiency'].includes(r.priority)) errors.push('guidance: invalid priority');
      if (![null,'low','medium','high','xhigh','max'].includes(r.reasoningEffort)) errors.push('guidance: invalid reasoning effort');
      if (!plain(r.rationale,280) || privatePattern.test(r.rationale)) errors.push('guidance: invalid rationale');
      if (Object.hasOwn(r,'evidence')) {
        const e=r.evidence;
        if (!fields(e,['method','source','locator','limitations']) ||
            e.method!=='vendor-guidance' || !source(e.source) ||
            !Array.isArray(p.sources) || !p.sources.includes(e.source) ||
            !plain(e.locator,280) || privatePattern.test(e.locator) ||
            !plain(e.limitations,500) || privatePattern.test(e.limitations)) errors.push('guidance: invalid recommendation evidence');
      }
      const key = JSON.stringify([r.task,r.complexity,r.priority]);
      if (seen.has(key)) errors.push('guidance: duplicate recommendation');
      seen.add(key);
    }
  }
  return errors;
}
