# modelaka

**Model, also known as.** An open catalog that maps the model IDs used by coding agents (Copilot CLI, Claude Code, Codex CLI, ...) to the canonical model behind them, with evidence of how and when each mapping was verified.

Different agent selectors can refer to the same model. Moving aliases and execution decorations complicate the relationship. Tools routing work across agents need to know which native ID really identifies which model for a specific agent version.

## Scope

modelaka is a companion to [models.dev](https://github.com/anomalyco/models.dev), the provider/model catalog. It adds agent/harness identities, native IDs, aliases, exact version scope and verification evidence. Upstream owns provider metadata and fixes. See the [design](docs/design.md) for the architecture and release/pinning contract.

## Consume the catalog

One static [api.json](api.json) exposes all agent entries, task types and model guidance. No API key, SDK or server is required. Pin an immutable release (or a full reviewed commit for the preview) and join canonical IDs to a separately pinned models.dev snapshot. See the [consumer contract](docs/consumer-api.md) for example lookups, release builds and evidence semantics.

## Data

One file per harness in [data/](data). Each entry:

| Field | Meaning |
| --- | --- |
| nativeModelId | Literal opaque, case-sensitive native selector. |
| kind | exact, alias (moving selector), or unknown (unresolved candidate). |
| canonicalModelId | models.dev canonical lab/model for exact; null otherwise. |
| status | active, deprecated, removed or unknown for the agent version. |
| harnessVersions | One exact version; empty only for an unscoped non-exact row with unknown status. |
| observed | {date, method, source} for a real versioned discovery; null if not observed. |
| verified | {date, method} for exact; null otherwise. |
| summary, useWhen | Original contributor guidance (max 280 chars each). |
| sources | Public HTTPS links or versioned local evidence links supporting the claim. |

**Observed ≠ verified ≠ entitled.** Observation records an advertised selector, verification establishes model identity, and entitlement is a separate runtime concern outside modelaka. A native ID may have separate rows for different versions. An alias never maps to an exact model. A new agent version needs its own evidence. Catalog presence is not entitlement. Unknown is preferable to a guessed mapping.

## Task suitability

[guidance.json](guidance.json) is independently keyed by canonical model ID, not native selector. It records sourced, dated editorial recommendations for specific tasks, complexity and priorities. Vendor guidance is not an independent benchmark, a mapping or an entitlement signal. Unknown tasks remain unknown; no model gets an invented universal score.

## Verify and contribute

Requires Node.js 22+. No dependencies.

```sh
node --test test/*.test.mjs
node scripts/validate.mjs
node scripts/validate.mjs --online
node scripts/build-api.mjs --check
```

Only version-specific vendor documentation or an explicitly maintainer-approved, isolated ACP probe with a native record can establish an exact mapping. No private data, copied provider descriptions, unapproved probes or automatic merges. Read [CONTRIBUTING.md](CONTRIBUTING.md) and the [maintainer agent specification](docs/maintainer-agent.md).

## Status

Early, pre-release. The [initial observation attestation](docs/evidence/2026-12-07-acp-catalog.md) preserves 20 Copilot CLI selectors and five Claude ACP adapter aliases; five Claude Code aliases are documented without a confirmed version. No canonical mappings have yet met the stricter verification policy. Coverage is not a claim of access. The static consumer artifact is a pre-release preview; release publishing is not yet activated. The read-only [maintenance engine](docs/maintainer-runbook.md) is available for comparing reviewed data, sanitized observations, vendor notices and upstream snapshots. External scheduling, PR publishing and the immutable release format are proposed, not implemented.

## License

[MIT](LICENSE).
