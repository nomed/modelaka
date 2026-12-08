# modelaka

**Model, also known as.** An open model identity and intelligence catalog for AI agents and assistants. It maps documented selectors and product labels (including ChatGPT, Codex CLI, Claude Code and Copilot CLI) to the canonical model behind them, with evidence of how and when each mapping was verified.

Different agent selectors can refer to the same model. Moving aliases and execution decorations complicate the relationship. Tools routing work across agents need to know which native ID really identifies which model for a specific agent version.

## Scope

modelaka is a companion to [models.dev](https://github.com/anomalyco/models.dev), the provider/model catalog. It adds agent/harness identities, native IDs, aliases, exact version scope and verification evidence. Upstream owns provider metadata and fixes. See the [design](docs/design.md) for the architecture and release/pinning contract.

## Consume the catalog

One static [api.json](api.json) exposes all agent entries, reviewed release coverage, task types and model guidance. No API key, SDK or server is required. Pin an immutable release (or a full reviewed commit for the preview) and join canonical IDs to a separately pinned models.dev snapshot. See the [consumer contract](docs/consumer-api.md) for example lookups, release builds and evidence semantics.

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

## Model-first discovery

Run `node scripts/find-models.mjs testing standard balanced` to retrieve unranked, evidence-linked candidates and separately verified agent bindings. See [Model Intelligence](docs/model-intelligence.md). No inference, account access or network required.

## Verify and contribute

Requires Node.js 22+. No dependencies. Run `node scripts/release-check.mjs` for all release checks, or append `--offline` for local checks only. See [external runner](docs/external-runner.md) for deployment without GitHub Actions.

```sh
node --test test/*.test.mjs
node scripts/validate.mjs
node scripts/validate.mjs --online
node scripts/build-api.mjs --check
```

Only version-specific vendor documentation or an explicitly maintainer-approved, isolated ACP probe with a native record can establish an exact mapping. No private data, copied provider descriptions, unapproved probes or automatic merges. Read [CONTRIBUTING.md](CONTRIBUTING.md) and the [maintainer agent specification](docs/maintainer-agent.md).

## Status

Early, pre-release. Inventory is derived from public vendor documentation and published source catalogs only. Codex CLI 0.174.0 has version-scoped documented selectors; rolling product labels remain unscoped. No account access or exact mapping is inferred. See [release monitoring](docs/release-monitoring.md) for the read-only scanner. Seven official stable GitHub release records are tracked; OpenCode and Cline have explicit empty inventories until public selector evidence is reviewed. Aider settings and Gemini CLI configuration are indexed from version-specific public source code; these are not live inventories. The static API is a preview; scheduling and release publishing are not yet activated.

## License

[MIT](LICENSE).
