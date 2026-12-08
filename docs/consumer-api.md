# Public catalog and task suitability

The single static `api.json` is the consumer interface. It combines reviewed agent records from data/ with original, evidence-linked task guidance from guidance.json. It does not vendor models.dev specifications or require any backend, npm package, API key or account.

## Fetch and pin

The first public release is [v0.1.0](https://github.com/nomed/modelaka/releases/tag/v0.1.0). Fetch its [api.json](https://github.com/nomed/modelaka/releases/download/v0.1.0/api.json), [manifest](https://github.com/nomed/modelaka/releases/download/v0.1.0/manifest.json), [checksums](https://github.com/nomed/modelaka/releases/download/v0.1.0/SHA256SUMS) and [upstream snapshot](https://github.com/nomed/modelaka/releases/download/v0.1.0/models-dev-catalog.json). Pin the source commit and verify digests; do not rely on a mutable latest URL.

For an unreleased preview, pin a reviewed full Git commit and fetch `https://raw.githubusercontent.com/nomed/modelaka/<full-commit-sha>/api.json`. A branch URL is useful for exploration, not reproducible production use. The checked-in preview has version and sourceCommit set to null so the commit does not have to contain its own hash. Relative evidence paths are resolved from that preview URL. The preview is not a release and must not be treated as reviewed before PR approval.

For a new reviewed release, the maintainer sets TAG to a new, unused semantic version and, on a clean checkout of the exact approved commit, runs:

```sh
node --test test/*.test.mjs
node scripts/validate.mjs
node scripts/validate.mjs --online
node scripts/build-api.mjs --check
node scripts/build-api.mjs --release "$TAG" "$(git rev-parse HEAD)" > /tmp/modelaka-api.json
sha256sum /tmp/modelaka-api.json
```

Upload those bytes as api.json on the new GitHub release, with checksum and the manifest defined by the design. Never overwrite an existing release or retag published bytes. Pin tag, digest, commit and the upstream snapshot independently. Release URLs follow `https://github.com/nomed/modelaka/releases/download/v0.1.0/api.json` for the published v0.1.0 release. The generator accepts a release identity but does not publish or certify that the supplied SHA is the actual checkout. The maintainer verifies it before publishing. Release evidence links use that exact commit. An optional latest/static domain can be added later; none is deployed.

## Schema version 1

- schemaVersion is the contract major (1).
- version and sourceCommit are null in the preview, or the release tag and source Git SHA.
- agents is keyed by harness slug; each value contains entries with the original fields, including exact version, kind, status, observed, verified and sources. Relative local evidence paths are rewritten from data-relative to API-root-relative in the preview, or to immutable commit URLs for release artifacts.
- taskTypes maps stable task slugs to original short definitions.
- modelGuidance is keyed by exact canonical lab/model ID, **not** by agent selector. Profiles contain method, reviewedOn, sources and recommendations.

Every recommendation has task (one taskTypes key), complexity (bounded, standard or complex), priority (quality, balanced or efficiency), reasoningEffort (null or a documented provider setting), and rationale. The priority describes when to consider the model, not an objective score or price claim. A null reasoning effort means no recommendation. A provider reasoning setting does not imply that a specific CLI supports it. Consumers must check the actual agent's supported options.

The initial profiles are contributor interpretations of official vendor guidance, explicitly tagged vendor-guidance. Sources and review dates are mandatory. They are not head-to-head rankings and do not claim independent measured performance. Missing guidance means unknown, not unsuitable. Do not copy upstream descriptions, infer from product names, extrapolate to newer model versions, or add numerical rankings without comparable evidence. The upstream online validator checks guidance IDs as well as exact mappings; guidance does not establish a native mapping.

## Example: model-first selection

```js
const api = JSON.parse(await readFile('modelaka-api.json', 'utf8'));
const upstream = JSON.parse(await readFile('models-dev-catalog.json', 'utf8'));
const task = 'feature-implementation';
const complexity = 'standard';
const priority = 'balanced';
const hints = Object.entries(api.modelGuidance).flatMap(([canonicalModelId,p]) =>
  p.recommendations
    .filter(r => r.task === task && r.complexity === complexity && r.priority === priority)
    .map(r => ({canonicalModelId, recommendation:r, evidence:p.sources})));

const candidates = hints.flatMap(h => {
  const metadata = upstream.models?.[h.canonicalModelId];
  if (!metadata) return [];
  return Object.entries(api.agents).flatMap(([harness,{entries}]) =>
    entries.filter(e => e.kind === 'exact' && e.verified && e.status === 'active' &&
      e.canonicalModelId === h.canonicalModelId)
      .map(e => ({harness,nativeModelId:e.nativeModelId,harnessVersion:e.harnessVersions[0],
        metadata, ...h})));
});
```

The pinned upstream file comes from https://models.dev/catalog.json. Use `models` for canonical identity and model-only metadata; use `providers` and explicit `canonical_model_id` links for serving costs, limits and lifecycle. Do not infer that a provider offering is a canonical identity.

This is candidate discovery, not execution admission. In v0.1.0, guidance can be read even though no native mapping qualifies; the example therefore produces zero automatically selectable agents. Later catalogs may have scoped exact mappings; do not assume they cover the latest stable release. Do not bypass this by matching ID spellings. The consumer must separately check the actual installed harness/version, available options, capabilities, quota, account entitlement, local policies, and its own cost/latency/quality measurements. Unknown eligibility must not silently become true. Do not estimate flat-plan agent cost from API token prices alone. A consumer can choose the least expensive available configuration that meets its own quality bar, and escalate on failure; modelaka does not rank or route requests.

## Future independent evaluations

Vendor positioning is an initial hint, not a model performance fact. A later evaluation extension should record the precise canonical model, harness/scaffold and version, reasoning effort, benchmark and dataset version, metric/unit, sample size, attempts, date and source. Compare scores only within comparable conditions. See https://www.swebench.com/verified for an example of how changing agent/scaffold versions affects comparability. Do not run paid evaluations without explicit approval. Consumers can retain private execution outcomes separately and use them for local policy optimization without uploading accounts, prompts, logs or session data. No benchmark scores or fabricated task rankings are included here.

## Contributing

Edit source data, not api.json by hand. Add original, narrowly scoped guidance supported by the linked vendor source and a real review date. Keep the existing identity verification standard. Run `node scripts/build-api.mjs > api.json` followed by all validations including `--check`, then open a PR for human review. The daily maintainer may propose evidence-backed guidance updates but cannot merge or run unapproved probes.

## Release coverage

Each agent contains a `release` object with latestVersion, latestReleaseDate, lastCheckedAt (UTC date), releaseSource, latestCatalogVersion, latestVerifiedVersion and coverage. latestCatalogVersion and latestVerifiedVersion refer to stable versions only; prerelease entries remain visible in entries but do not count as stable coverage. Counts refer to the exact latest known stable release. Null means unknown; partial means at least one scoped row, never complete coverage. A documented source catalog is not proof of a live account inventory. Check the date before treating release metadata as current. Rolling web assistants may have null versions. The current snapshot is not a live feed.
