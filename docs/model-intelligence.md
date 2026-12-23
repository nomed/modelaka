# Model Intelligence — v0.2 direction

Modelaka supplies public model identity and task suitability evidence. It does not execute models, route requests, inspect accounts, infer availability, or duplicate provider prices and limits.

## First increment: model-first discovery

```sh
node scripts/find-models.mjs testing standard balanced
```

The dependency-free discovery function accepts a catalog and a task, complexity and priority. `all`, or a missing field, matches any value (the command still needs all three arguments); any other unknown value, including a field set to `undefined`, is an error. Code that routes work must check that its query names an exact task, complexity and priority first. It returns matching canonical model IDs with original rationale, evidence method, source URLs and review date, plus separately qualified native bindings. Candidates are sorted alphabetically, never ranked. No match is unknown, not unsuitable, and the search is never widened silently. An empty binding list does not invalidate a recommendation; it means no current catalog row meets the binding contract. Consumers must still check installed version, actual entitlements, operational capabilities and policy. The command performs no network or model calls.

## Next increments

1. Stabilize the task taxonomy with explicit definitions and examples.
2. Expand model profiles only from independently accessible public sources, including relevant Gemini models.
3. Introduce a separate evidence registry for independent evaluations. Record model ID, harness/version, dataset/version, metric, sample size, reasoning configuration, date and source. Do not combine incompatible benchmarks or derive universal scores.
4. Distinguish vendor positioning, contributor interpretation and independent measurement. Add selection constraints only when supported by evidence.
5. Deploy the implemented [catalog explorer](explorer.md) from a pinned release artifact after review and browser acceptance. A dependency-free prototype is described in [Catalog explorer](explorer.md).

Scope: prioritize existing mainstream agents. Do not expand the Cline or OpenCode inventories in this cycle. Do not execute paid evaluations without approval. Foundation release validation and human review remain prerequisites to publishing v0.1.0 or v0.2.0. No automatic merge or external infrastructure dependency.
