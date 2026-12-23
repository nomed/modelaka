# Modelaka — Product Book

[Italiano](it.md) · [Book scope and sources](README.md) · [Website source](../website/) · [Published releases](https://github.com/nomed/modelaka/releases)

This Book explains the catalog and its integration contract. It describes the published catalog and explicitly distinguishes work that exists only in the repository. It does not certify availability for any account.

## Contents

1. [Architecture and ownership](#architecture)
2. [Model identity and agent selectors](#identity)
3. [Model intelligence](#intelligence)
4. [Consume the catalog](#integration)
5. [Evidence, versions and releases](#trust)
6. [Maintenance and contribution](#maintenance)
7. [Boundaries and future work](#boundaries)

<a id="architecture"></a>
## 01 — Architecture and ownership

When several AI agents expose different model selectors, knowing the provider's model catalog alone is insufficient. Modelaka adds the agent layer: which literal selector is documented or observed, for which version, and whether evidence identifies a canonical model. It also supplies sourced task guidance independent of native selectors keyed by the canonical model.

Three layers have different responsibilities:

| Layer | Owns | Does not establish |
| --- | --- | --- |
| models.dev | Canonical model keys, provider offerings, provider metadata | Agent selector identity or account access |
| Modelaka | Native selectors, version scope, evidence, task guidance | Execution rights, agent costs, routing |
| Consumer / execution harness | Installed agent, supported options, authorization, quota, budget and policy | New identity claims without evidence |

The consumer joins two pinned catalogs using the literal canonical model key (lab/model). A provider offering is not a harness or a canonical model. Two or an AI Harness could consume the catalog alongside their own economics and runtime policy; no deployed integration is asserted.

**Reference:** [Architecture decision](../docs/design.md#decision-companion-to-modelsdev), [consumer contract](../docs/consumer-api.md).

<a id="identity"></a>
## 02 — Model identity and agent selectors

A harness is a specific execution surface, such as a CLI or adapter. Its selectors are opaque, case-sensitive values. Do not remove suffixes, interpret decorations or equate matching names. One native selector can have different entries for different exact versions.

| Identity kind | Meaning | Canonical ID |
| --- | --- | --- |
| exact | Version-specific evidence establishes a fixed identity | Present |
| alias | A selector with a changing target | null |
| unknown | Evidence does not establish an exact identity or alias classification | null |

Lifecycle status (active, deprecated, removed, unknown) is independent of identity kind. Version scope consists of one exact version; an unscoped non-exact candidate has no version and unknown status. Never extrapolate verification to a newer version.

**Observed, verified and entitled are independent facts.** An observation records an actual versioned discovery; verification establishes identity under the evidence contract; entitlement requires a runtime check outside Modelaka.

Illustrative example: two fictional agents advertise `model-x` and `fast-x`. Name similarity cannot establish correspondence. A documented listing is not necessarily a live observation; neither establishes identity by itself. Record unknown where evidence is incomplete.

**Reference:** [Data contract and verification](../docs/design.md#data-contract), [agent inventories](../data/), [public evidence](../docs/evidence/).

<a id="intelligence"></a>
## 03 — Model intelligence

Start from an explicit task type, its complexity (bounded, standard, complex) and its priority (quality, balanced, efficiency). A priority is an editorial selection context, not a cost or performance score. The task taxonomy lives in the catalog.

Run a local query from a reviewed source checkout:

```sh
node scripts/find-models.mjs testing standard balanced
```

Discovery returns matching canonical IDs, rationale, evidence method, sources, review date and separately qualified active exact bindings. Results are alphabetical, not ranked. The consumer may consider the candidates, but can only proceed to runtime checks from an eligible verified binding. No match means unknown, not unsuitable; an empty binding list does not invalidate task guidance.

The [Website](../website/) starts from the same task on the published catalog, with complexity and priority set to All, and the [Catalog Explorer](../explorer/) runs any query. When nothing matches every filter, both show the guidance for the same task and say so; the command never widens a query. Both show each candidate's rationale, sources and verified bindings. The rationales are contributor interpretations of vendor guidance, not independently measured comparative results.

The [selection audit](../docs/selection-audit.md), a repository script rather than published data, sorts discovery queries, at its stated revision, into those without guidance, with guidance only and with verified bindings. Textual selector overlaps are review leads only; never route using them. Shadow examples in the repository are not a production decision engine.

**Reference:** [Model intelligence](../docs/model-intelligence.md), [guidance](../guidance.json), [discovery function](../scripts/discover.mjs).

<a id="integration"></a>
## 04 — Consume the catalog

This chapter shows how to obtain a verifiable catalog snapshot, read it from an application and explore it.

### Tutorial: obtain a reproducible snapshot

1. Choose a [published release](https://github.com/nomed/modelaka/releases) and pin its tag. Download all its assets into one directory: they include api.json, the manifest, SHA256SUMS, the source archive and the separately pinned models.dev snapshot and license.
2. Verify digests with `sha256sum --strict -c SHA256SUMS` in a compatible environment; retain tag, source commit, digest and upstream provenance. Do not silently substitute the repository preview.
3. Read schemaVersion, version and sourceCommit. Schema version 1 groups entries under agents, defines taskTypes and indexes modelGuidance by canonical ID.
4. Join model identity to the pinned upstream models object, not the provider offering key. For task selection, consume the documented discovery result.
5. Before execution, check an active verified exact binding for the installed harness/version, then verify actual supported settings, access, quotas and local policy. An empty binding list means no evidenced route, not a reason to guess.

The checked-in api.json has null version and sourceCommit: it is a preview. Published artifacts carry release identity; relative evidence paths differ between preview and released form. A file's declared version is not proof of authenticity.

### How to explore

The [Catalog Explorer](../explorer/) is a static UI with model discovery and agent inventory, published as a page of the Website from a pinned release. To run your own, serve the repository root for development, or build it against a digest-checked release using the [Explorer guide](../docs/explorer.md). The repository preview is not a production pin. Local imports remain in the browser and are labeled unauthenticated; verify checksums separately.

**Reference:** [Schema and code examples](../docs/consumer-api.md#schema-version-1), [consumer tutorial](../docs/consumer-api.md#example-model-first-selection), [Explorer build contract](../docs/explorer.md#release-only-deployment).

<a id="trust"></a>
## 05 — Evidence, versions and releases

A claim of exact identity requires official version-specific documentation or an explicitly approved isolated probe with a native record that establishes the correspondence. A self-report or familiar selector is not enough. Preserve sources, dates, version scope and review evidence. Public evidence must be sanitized and never contain credentials or private data.

The read-only release scanner records official package stable tags and prerelease channels. A version is not a model inventory. Each version requires evidence review; a failed report is unknown, and the previous successful snapshot must be labeled stale. Rolling product labels are not exact package versions.

The released catalog and upstream snapshot are immutable artifacts. A new review produces a new release, not replacement of old bytes. The online validator checks upstream canonical IDs for freshness, not identity or entitlement.

Figures such as the number of agents, selector entries and exact mappings belong to one release. The release notes and the [Website](../website/) report them for the published catalog; they never describe live coverage.

**Reference:** [Verification](../docs/design.md#verification), [release monitoring](../docs/release-monitoring.md), [release artifacts](https://github.com/nomed/modelaka/releases).

<a id="maintenance"></a>
## 06 — Maintenance and contribution

The read-only maintenance engine consumes sanitized observations and vendor notices plus old and new upstream snapshots. It produces proposed differences for human review; it does not execute agent prompts, change files, create PRs or merge. The external runner can execute the native release checks without GitHub Actions.

For contributions, create a branch, preserve literal selector and version, cite acceptable evidence, run the validators and tests, then submit a reviewable PR. Leave uncertain entries unknown. Send corrections to provider/model metadata upstream; do not silently override them here.

```sh
node --test test/*.test.mjs
node scripts/validate.mjs
node scripts/validate.mjs --online
node scripts/build-api.mjs --check
```

The maintainer specification describes a proposed scheduled workflow. External collection, automated PR publishing and periodic scheduling are not asserted as active. No paid probe is authorized by this Book; approval must be separate, scoped and documented.

**Reference:** [Contribution guide](../CONTRIBUTING.md), [maintainer policy](../docs/maintainer-agent.md), [runbook](../docs/maintainer-runbook.md), [external runner](../docs/external-runner.md).

<a id="boundaries"></a>
## 07 — Boundaries and future work

Modelaka is a catalog and a source of selection guidance, not an inference service, routing engine, telemetry collector, entitlement checker or FinOps system. Provider API prices cannot establish agent subscription costs. Consumers own operational policy and independently assess whether a candidate is executable.

Possible future increments in the source design include expanding task guidance and an independent evaluation evidence registry with comparable configurations. These are directions, not availability claims. Avoid universal scores, implicit extrapolation or mixing incomparable benchmarks.

Use the [Website](../website/) to introduce the product, this Book for concepts and integration, and the [Catalog Explorer](../explorer/) to work with the real catalog. A future Atlas will report evidence-based maturity; until then use the [published releases](https://github.com/nomed/modelaka/releases) and source documentation.

**Reference:** [Model intelligence roadmap](../docs/model-intelligence.md#next-increments), [selection audit](../docs/selection-audit.md).
