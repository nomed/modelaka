# modelaka

**Model, also known as.** An open model identity and intelligence catalog for AI agents and assistants. It records documented selectors and product labels (including ChatGPT, Codex CLI, Claude Code and Copilot CLI), and establishes canonical model identities only where version-specific evidence supports a verified mapping.

Different agent selectors can refer to the same model. Moving aliases and execution decorations complicate the relationship. Tools routing work across agents need to know which native ID really identifies which model for a specific agent version.

## Scope

modelaka is a companion to [models.dev](https://github.com/anomalyco/models.dev), the provider/model catalog. It adds agent/harness identities, native IDs, aliases, exact version scope and verification evidence. Upstream owns provider metadata and fixes. See the [design](docs/design.md) for the architecture and release/pinning contract.

## Consume the catalog

One static `api.json` exposes all agent entries, reviewed release coverage, task types and model guidance. No API key, SDK or server is required.

**Latest published release at this website candidate: [v0.3.0](https://github.com/nomed/modelaka/releases/tag/v0.3.0).**

- [Download api.json](https://github.com/nomed/modelaka/releases/download/v0.3.0/api.json)
- [Pinned models.dev snapshot](https://github.com/nomed/modelaka/releases/download/v0.3.0/models-dev-catalog.json)
- [Manifest](https://github.com/nomed/modelaka/releases/download/v0.3.0/manifest.json) and [SHA-256 checksums](https://github.com/nomed/modelaka/releases/download/v0.3.0/SHA256SUMS)

Pin the release tag, source commit and artifact digests for reproducibility. The [repository api.json](api.json) is a development preview. Join canonical IDs to a separately pinned models.dev snapshot. See the [consumer contract](docs/consumer-api.md) for example lookups, release builds and evidence semantics.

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

## Catalog explorer

The dependency-free [catalog explorer](docs/explorer.md) supports model-first discovery and native selector inventory. Build a static site from a pinned, digest-checked release artifact using `scripts/build-explorer.mjs`. The repository preview is not a production pin. It is live, as a page of the website, at https://nomed.github.io/modelaka/explorer/. `scripts/build-site.mjs` builds the mirrored public site: the website, including its Explorer page.

## Website

The [website source](website/) is a bilingual static site, live at https://nomed.github.io/modelaka/. See [local preview instructions](website/README.md). It includes the [Product Book](book/README.md), which explains the concepts and the integration contract.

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

The first public release v0.1.0 remains available; v0.3.0 is the latest published release at this revision. It refreshes the catalog for current agent versions, includes the offline selection audit in its source, and reports zero exact mappings. The development catalog includes documented selectors from public vendor sources and version-scoped ACP probe attestations. Codex CLI 0.174.0 and 0.180.0 and Gemini CLI 0.72.1 and 0.74.1 have version-scoped documented selectors; the eight full Claude Code model names that a changelog entry adds literally are scoped to that version, so stable 2.1.357 has no version-scoped coverage; rolling product labels remain unscoped. Account entitlement is never inferred. Two reported Copilot CLI probe candidates are scoped to prerelease 1.0.121-2 but remain unresolved pending the required public approval reference and review; version-scoped coverage for stable 1.0.129 is missing. The v0.1.0 artifact contains no exact mappings. See [release monitoring](docs/release-monitoring.md) for the read-only scanner. Eight official stable GitHub release records are tracked; OpenCode, Cline and claude-agent-acp have explicit empty inventories until public selector evidence is reviewed. Aider settings and Gemini CLI configuration are indexed from version-specific public source code; these are not live inventories. The repository API is a preview; the release API is versioned. Periodic scheduling is not yet activated.

## License

[MIT](LICENSE).
