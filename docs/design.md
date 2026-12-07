# Design: the agent layer

Status: proposed for human review. This document defines a catalog contract, not an execution service.

## Problem and boundary

An agent's model selector is a versioned interface, not a provider API. Different agents can expose different spellings for the same underlying model, reusable aliases can change targets without an agent upgrade, and decorated IDs can represent execution options as well as model identity. A successful discovery call does not prove that the local operator can authenticate, use a model, or pay for it.

modelaka answers one narrow question: given a harness, its exact version and an opaque native model ID, what identity is supported by evidence? It does not route requests, detect subscriptions, estimate agent billing from provider prices, collect telemetry, or infer entitlement.

## Decision: companion to models.dev

[models.dev](https://github.com/anomalyco/models.dev) (formerly sst/models.dev) owns provider and canonical model facts: pricing, limits, capabilities and provider lifecycle. modelaka owns harness selection IDs, observed versions, alias classification, evidence and original selection guidance. A canonical ID is the literal `lab/model` key in the upstream model-only metadata. Use the `models` object in models.dev's combined catalog as the identity authority. Its separate `providers` object describes serving offerings, including `canonical_model_id` where upstream establishes a correspondence. A provider offering such as github-copilot is neither a canonical model identity nor a CLI or proof of agent access. Do not infer identity from spelling, a provider offering key or an upstream offering alone.

| Option | Benefits | Costs |
| --- | --- | --- |
| Companion (selected) | Small independent catalog; clear ownership; independent refresh; no replicated provider facts | Two pinned inputs; consumers perform an explicit join |
| Superset with pinned upstream projection | One convenient download; atomic metadata/mapping snapshot | Larger artifacts; upstream refresh and attribution machinery; stale prices/capabilities if consumers treat the bundle as live; risk of silent divergence |

Both repositories are MIT-licensed. We link and attribute models.dev, do not copy provider descriptions, and do not vendor its catalog into the core distribution. If a separate generated convenience bundle is introduced later, it must be byte-for-byte derived from a pinned upstream input (or a documented deterministic projection), include upstream copyright and full MIT license, record source URL, revision if known, digest and retrieval date, and label upstream versus modelaka fields. No manual overlays of provider facts. Preserve the upstream notice when redistributing a snapshot. Send corrections to the upstream repository first, link the upstream issue/PR in modelaka proposals, and wait for an upstream fix rather than silently overriding a fact. Do not invent a canonical ID when upstream lacks it.

The [upstream combined catalog](https://models.dev/catalog.json) is a changing document with canonical `models` and separate `providers` maps. The online validator checks the canonical model keys, not provider offering IDs. A release must not depend on whatever it returns on a future day. The live online validator is a freshness check, not an immutable lock or a substitute for verification.

## Data contract

One JSON file per harness in `data/`; the file name is its stable slug. A harness represents a particular execution surface (CLI or adapter), not a provider. If adapters expose incompatible selector contracts, give them distinct harness IDs; do not assume one applies to another. IDs are case-sensitive and opaque, including any decoration (for example `gpt-6-astra[high]`); never remove a suffix or normalize punctuation to guess a canonical ID.

Each entry contains:

- `nativeModelId`: the literal advertised or documented selection ID.
- `kind`: `exact` (verified fixed identity), `alias` (known moving selector), or `unknown` (candidate whose exact identity/classification is not established).
- `canonicalModelId`: upstream canonical lab/model for exact entries only; null for aliases and unknowns.
- `harnessVersions`: one exact version for a scoped entry; empty only for a non-exact, unscoped candidate. A single version per row ties evidence and lifecycle to that version; no wildcards/ranges and no extrapolation. Rows with the same native ID on different versions are permitted, but a given (native ID, version) is unique. At most one unscoped row per native ID, separate from scoped rows.
- `status`: active, deprecated, removed, or unknown. This is agent lifecycle, independent of upstream provider lifecycle. An unscoped entry must have unknown status. Never interpret active as entitled.
- `observed`: {date, method, source} for a real version-scoped catalog discovery; null if none. Allowed methods: acp-catalog and cli-catalog. Source must be present in sources. Discovery never sets canonical identity, lifecycle, or verification. A CLI and its ACP adapter are separate surfaces when their versions/contracts differ; record the actual surface and do not infer the underlying CLI version from an adapter version.
- `verified`: {date, method} for an exact row, null otherwise. Date is a real UTC calendar date; sources must establish the same version, native ID and actual canonical correspondence. One record cannot cover multiple versions.
- `summary`, `useWhen`: short, original contributor prose (max 280 characters each). Use guidance for unknowns/aliases should communicate the uncertainty.
- `sources`: non-empty public HTTPS links or a relative link from data/ to a regular Markdown attestation under docs/evidence/ (e.g. ../docs/evidence/2026-12-07-acp-catalog.md). No URL credentials or query strings. Evidence must be reviewable without access to a private repo, account or raw log. The validator checks local evidence exists, not its factual correctness.

For a new version, add a new row after obtaining appropriate evidence; do not extend an existing verification. A known alias stays an alias even after observing a target. Alias target histories, explicit reasoning-effort metadata and lifecycle dates are deferred until real evidence and a consumer need justify them. If introduced, alias observations are separate historical records keyed by harness, version, date and context, never a canonical mapping; reasoning metadata is an independently sourced option, not identity; lifecycle dates distinguish announced effective dates from first observed absence. Preserve older reviewed releases and do not rewrite history. A removed row may retain a historical verified identity; it is not selectable.

The initial seed is not a trusted fixture merely because it was committed first. Preserve observations with a version, date, method and sanitized attestation even when identity is unresolved; retain unscoped documented aliases where the version is not established. The initial [evidence record](evidence/2026-12-07-acp-catalog.md) preserves known selectors and the limitations of historical probes. Requalification is a separate human-reviewed change, not automatic promotion.

### Verification

Only these methods establish an exact identity:

- `provider-documentation`: official agent-vendor documentation explicitly establishes the exact selector, underlying model and harness version (or lists the specific version in a documented applicability range). Live model names or generic provider documentation alone are insufficient.
- `acp-probe-native-record`: with explicit maintainer approval for the particular harness/version/ID and quota budget, execute one minimal prompt (e.g. Reply with exactly: ok) over ACP in an isolated profile. No tools, filesystem access by the model, terminal, hooks, plugins or MCP servers; deny all permissions and fallback. Pin adapter and CLI versions; use a disposable config/home and scratch area, minimal allowlisted environment with no tokens, no inherited operator profile or credentials. If authentication is necessary, only an explicitly approved isolated test profile may be provisioned by the maintainer; never export credentials or identifiers. The same run's native session record must identify the model that actually answered, with a publicly supportable link to the canonical ID. Requested selector, prompt text, self-report, API-call ID shape, success, and catalog discovery do not prove identity. Missing isolation, undocumented fallback, failed or ambiguous record means unknown. Publish only a sanitized structured attestation, not logs or account data.

A documentation-only change needs no probe. Observed (selector seen), verified (identity established) and entitled (user may run it) are independent facts. A catalog observation without exact identity evidence remains unknown or alias. Evidence date is not a universal freshness guarantee; aliases may change even within one version. A model record is never an entitlement check.

## Consumer contract

1. Load a reviewed catalog version and upstream metadata snapshot. Index exact rows by (harness, harnessVersion, nativeModelId), matching strings exactly.
2. Expose observed candidates to consumers as discovery information, including their date and source. On canonical lookup return unknown if no exact versioned row, or if its kind is alias/unknown. Never fall back to another version or turn an alias into a fixed model.
3. For an exact row, join canonicalModelId to the pinned upstream canonical `models` key. If provider-specific metadata is needed, find the relevant offering separately, using upstream's explicit `canonical_model_id` correspondence rather than guessing. If absent or inconsistent, return unresolved metadata; never guess. Deprecated/removed/unknown lifecycle should not be automatically routed. Keep historical attribution distinct from eligibility.
4. Separately check runtime authentication, account/organization entitlement, quota and local policy. For automatic selection, require an active verified mapping and successful independent runtime eligibility checks; if any are unknown, fail closed or ask the operator. Provider prices are not agent subscription/credit costs.

## Releases and reproducibility

Proposed release convention (not yet implemented): publish reviewed, immutable GitHub releases with SemVer tags (start at v0.1.0 after approval); before 1.0, bump minor for breaking contract changes, patch for compatible data/evidence corrections. After 1.0 use normal SemVer. Include schema version, source commit, changelog of mapping/status/coverage changes, a deterministic archive of data and documentation, SHA-256 checksums, and the models.dev validation input identity in a release manifest. Breaking changes need migration notes. Never retag a release or regenerate different bytes under the same version; publish a new release. Human release approval follows PR review and validation.

For every reviewed release, record the upstream API URL, retrieval UTC timestamp, SHA-256 of exact downloaded bytes, and source commit/build version if actually known (do not equate the current API with a guessed Git commit). Keep the validated upstream bytes available as a separately identified upstream snapshot in an immutable artifact store, with attribution/license, or identify an immutable upstream artifact that yields those exact bytes. This is an independent input, not a copy of upstream facts inside modelaka's core catalog. A digest alone cannot recover mutable API bytes.

Consumers pin the release tag **and** commit/archive checksum plus the upstream artifact URL/version and checksum in their dependency lock. Download once, verify digests, cache both inputs and join locally; no required online fetch at runtime. Consumers can refresh upstream independently, but must recheck joins and explicitly update their lock. If a canonical ID disappears upstream, do not silently skip validation, delete historical evidence or remap it; investigate upstream, use the older locked pair for historical analysis and block a new release until resolved. If upstream is down, use the last reviewed lock for runtime and report live validation as blocked; never call it passed. HEAD and live catalog.json are discovery inputs, not production pins.

This PR defines these contracts only; it creates no release, upstream snapshot, scheduler or probe implementation.

## Static consumer artifact and task guidance

The [consumer API contract](consumer-api.md) specifies the deterministic single api.json, a versioned release build, and the separate canonical model guidance layer. Vendor guidance is editorial and sourced, not independently benchmarked, and never qualifies a harness mapping or user entitlement. Existing per-entry useWhen remains a selector-specific hint. No provider facts are forked.

## Maintenance

The [maintainer agent specification](maintainer-agent.md) defines a proposal-only workflow. Every change, including generated files, goes through a pull request and human review. Protect main against direct writes and enforce required human review where repository settings permit; no bot merge exception is authorized.
