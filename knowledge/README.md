# Knowledge Foundation — K01 source governance

Status: candidate design, not operational collection. Baseline: v0.3.0; main 84b56c6ed1c4bf7585543e0f854a9919ac46a5a6. Tracks #29; #26 is UX, #27 is guidance coverage, #15 is Book. Preserve public contract and existing reviewed sources.

## Information we need

| Entity | Key / essential fields | Owner and meaning |
| --- | --- | --- |
| Canonical model | upstream lab/model ID, family, exact release, lifecycle, modalities, context and output limits, structured output, tools, reasoning modes, weights/license | models.dev canonical metadata; model cards and official docs are evidence for claims, not silent upstream overrides |
| Serving offering | provider + offering ID, canonical join if established, region/tier, availability, timestamped price and units | provider / models.dev; OpenRouter-specific facts remain separate; not subscription costs |
| Agent release | harness slug, surface, exact version or rolling release evidence, release date, supported settings | official release sources |
| Native selector observation | harness + exact version + literal selector, scope/completeness, method, observedAt | approved catalog observation or documented listing, distinct methods |
| Identity binding | selector + version + canonical model, evidence and verification status | existing exact mapping contract; aliases and unknown stay distinct; entitlement external |
| Capability claim | subject, predicate, typed value/unit, conditions, evidence IDs, method, effective time, reviewed status | vendor claim / observation / independent result are distinct; conflict remains visible |
| Evaluation | benchmark/version/split, exact model, harness/config, tools/reasoning, metric/unit, sample size, uncertainty if available, evaluation date and provenance | benchmark publisher; no comparisons across incompatible protocols |
| Task guidance | canonical ID, task, complexity, priority, rationale, constraints, evidence IDs, reviewedAt, valid interval | Modelaka authored evidence-linked recommendation; not ranking or executable choice |
| Source record | id, owner/authority, endpoint, access and use rights, cadence, required schema, parser version, last success and status | registry plus runtime observations; cadence target not evidence of live service |

Do not create a second canonical catalog, vendor pricing database or operational entitlement registry. Two owns agent economics and account context; the execution harness owns actual availability and policy.

## Acquisition and rights

[Source registry](sources.json) is machine-readable. Existing release-sources.json and guidance.json remain canonical inputs for their current fields, referenced instead of copied. The source registry's stage is a design/contract classification, not runtime health. Candidate sources are disabled until endpoint, permission, scope, parser, retention and publication rights are qualified. Public accessibility is not redistribution permission.

Source families: upstream JSON; official release metadata; vendor documents; public model cards; independently published measurements; authorized native observations. Source policy determines whether storage is exact attributed snapshot, link/digest and original factual summary, specific licensed results, restricted internal use, or hold. Do not retain raw restricted payloads in the public repo. No credential provisioning, paid APIs, inference or public redistribution newly authorized here.

Primary references checked 2026-12-23: [models.dev API](https://models.dev/) and [MIT notice](https://github.com/anomalyco/models.dev/blob/dev/LICENSE); [OpenRouter models API](https://openrouter.ai/docs/api/api-reference/models/list-all-models-and-their-properties); [Hugging Face model cards](https://huggingface.co/docs/hub/model-cards); [LiveBench license](https://github.com/LiveBench/LiveBench#license); [SWE-bench results](https://github.com/SWE-bench/experiments); [Artificial Analysis data API rights](https://artificialanalysis.ai/data-api). These document source mechanisms; no collector was executed. LiveBench results are CC BY 4.0 per its README, not its private tasks. Artificial Analysis free access is internal only; do not include it in public builds without explicit rights.

## K02 proposed archive contract

Separate source registry, acquisition attempts, immutable evidence objects, extracted claims, review decisions and published projections. For each attempt record source ID, scoped external key, started/finished UTC, outcome, status/ETag where available, parser version, previous receipt and error class. An evidence record stores stable ID, source URI, published/observed/retrieved timestamps (nullable if unknown), source revision, SHA-256, media type, byte length, rights decision and optional permitted payload location. Store payload by content digest only when rights allow; otherwise record permitted references and original factual summaries. No secret-bearing raw outputs.

A claim references evidence IDs and exact source locator/span where available, subject/predicate/value/unit, conditions, evidence class, effective interval, system recording interval, supersedes/conflicts-with and review state. Evidence is immutable; corrections append events, never overwrite prior knowledge. An unchanged payload can produce a new successful check receipt without duplicated content or a new claim. Failed acquisition is not deletion. Retracted evidence and changed permissions block affected projections and trigger review.

K02 vertical slice: models.dev + one tracked npm release source, using permitted artifacts and deterministic replay. Prefer a small SQLite metadata store with content-addressed files on a durable external runner; keep storage adapter boundary for future object store/DB choice. This is a proposed technology choice, not a deployed service. Backup/restore, idempotency, retries and lineage tests before expansion. Public JSON releases remain deterministic reviewed projections, not the mutable archive.

## Freshness and execution

Cadences in registry are proposed target schedules, maxAgeHours defines stale threshold after last successful check; event-driven sources have no wall-clock SLO until approved version discovery policy. Track last attempt independently from last success. Unknown when never checked, fresh when last success within threshold, stale otherwise, blocked/error as separate condition; no false freshness from failed attempts. Retain prior reviewed data with stale labels. Compare source lag, not release age alone.

Reuse existing check-releases.mjs, maintain.mjs and upstream validator. Runner must be external, controlled, bounded concurrency/rate and cost, single-flight, durable receipts, no execution of fetched content, no private paths or credentials in repository. Proposals are deduplicated and reviewed, not automatic exact mappings. Native validation and human approval precede release/publication. #27 must report coverage by task and evidence class, not fill cells without support.

## K01 acceptance

- Versioned registry with unique IDs, authority, locator, acquisition policy, redistribution policy, proposed cadence and stale threshold.
- Every existing source family mapped; candidate endpoints and permissions remain explicit gaps.
- Review licensing/terms before enabling a collector; document evidence and decision per artifact.
- Entity/field ownership and temporal/evidence contract agreed; no changes to current catalog semantics, website, Explorer, Book or release artifacts.
- Native registry tests and source review. No claims of active schedules, release or production qualification.

K02–K12 master plan lives in issue #29. K01 does not activate any source.

## K02 offline persistence pilot

Implemented in `archive.mjs`, requiring Node 22.13+ (node:sqlite; experimental on Node 22). A single durable SQLite database stores content-addressed payloads in a separate blobs table, evidence metadata and append-only receipts in one transaction. This deliberately replaces separate files for the pilot to make receipt/payload commits and backup atomic. The archive API hides the storage layout from future collectors; larger payload storage may be moved later. Use an operator-controlled path outside the public repository. No archive file is committed.

Only models.dev catalog and Codex npm release metadata are permitted by the pilot policy. models.dev exact bytes are retained under the existing attributed snapshot contract; npm retains only a deterministic version/date/prerelease projection, with raw digest in each receipt. The source URL is derived from the registry; offline inputs are not proof of network provenance. Fixture and offline-import histories are separated; freshness is relative to that recorded input, not a live health claim. Each successful append records a receipt even if evidence is unchanged, retries with the same ID are idempotent and changed retries conflict. Failed receipts record only a bounded error class and never delete data or refresh last success. Invalid input is rejected without writes; the caller can explicitly record invalid-payload as a failed acquisition. No extraction of capability claims or publication is implemented.

Run `node --test test/knowledge-archive.test.mjs test/knowledge-sources.test.mjs`. Tests use synthetic inputs only; no HTTP access, credentials or scheduler. `EvidenceArchive.append()`, `history()`, `status()`, `evidence()`, `verify()`, `backup()` constitute the initial storage boundary. Backups use SQLite VACUUM INTO, refuse an existing destination, and are verified by reopening. K03 must add qualified network acquisition with bounded requests, provenance/rights checks, conditional requests and explicit failure receipts; K04 will extend delta and deduplication semantics. No production deployment or release implied.

## K03 one-shot collection pilot

`node scripts/collect-knowledge.mjs --archive /operator-owned/archive.db` (parent directory must exist; outside repository). Node 22.13+; no credentials, scheduler or paid calls. Explicit invocation only. The allowlist is models.dev catalog JSON and the Codex package metadata derived from the existing npm registry entry. Bounded GET (20 seconds, maximum 64 MiB streamed body, JSON only, no redirect); HTTP 200 validated before storage, ETag conditional 304 only with same scoped live predecessor and compatible evidence. Failed requests, malformed/oversize responses and network/timeouts record bounded errors without advancing last success. No raw npm payload storage. Schema v2 transactionally migrates v1, keeping old fingerprints; live history is separate from fixture/import. Results describe acquisition, not verified bindings, recommendations or published changes. Do not copy the archive into Git. Review source rights and MIT attribution on any future export. CLI exits nonzero on any failed source. Test `node --test test/knowledge-*.test.mjs`; first live invocation and repeat on authorized external runner are required for qualification. No schedule enabled.

## K04 change detection and durable checkpoint

`node scripts/diff-knowledge.mjs --archive /operator-owned/archive.db` processes at most 20 pending live receipts per pilot source per invocation. Rerun if moreMayRemain is true. Collection and delta processing are separate explicit operations, so a failed analysis never loses collected evidence. No network, scheduler, public projection or recommendation updates. The journal stores a versioned event and checkpoint atomically, keyed by receipt ID and source/scope/mode. Retry processes no event twice. It uses the existing SQLite archive; its tables have their own schema version. SQLite backup includes the journal; event digests are checked on read.

The first successful receipt establishes a baseline (K05 will extract that full snapshot). Identical evidence or valid 304 produces unchanged; JSON key-order-only changes produce representation-only; other non-entity envelope changes stay visible. A new snapshot is compared by canonical model, provider metadata, provider-specific offering, or package release facts. Events list added, changed (top-level changed fields, prior/current hashes), and missing-candidate; absence is never removal. Failed acquisitions leave the comparison baseline intact. Late receipts or overlapping changed acquisitions/conditional responses with a different evidence ID are flagged for review without rolling back that baseline. This is a conservative pilot; chronological reconciliation of ambiguous observations, field-level semantic normalization, source completeness and cross-source claim conflicts remain subsequent work. Raw entity values are retrieved from archived evidence only; this journal is internal and not a public release artifact.

Targeted tests: `node --test test/knowledge-delta.test.mjs`; native archive integration/backup added to `test/knowledge-archive.test.mjs`. K04 local tests use a SQLite storage-boundary fixture, not live sources. Full archive integration, real baseline ingestion, review of source rights and cumulative qualification are still required.

## K05 deterministic knowledge extraction — offline pilot

Run `node scripts/extract-knowledge.mjs --archive /operator-owned/archive.db` after collection and delta processing. Bounded 20 pending events per source per invocation, repeat while moreMayRemain. Separate fixture/import/live modes inherited from the journal. Only canonical models.dev fields (identity label/family, dates, modalities, token limits, declared boolean capabilities including schema-2 supported flags) and normalized npm package version facts are extracted. Each proposal references exact evidence ID, JSON Pointer, source, scope, acquisition receipt, mode and observed time in its event envelope. The first accepted baseline is extracted; subsequent accepted semantic changes generate only changed supported fields. Missing/invalid fields or missing subjects are review candidates, never false or removed. No extraction from error, ambiguous/late, unchanged or non-entity events. Offering facts, vendor document interpretation, benchmarks, entitlement, cross-source conflicts and recommendation derivation remain future increments. All facts are source-reported proposals, not reviewed claims. No public catalog changes. Existing upstream schema-2 examples: `models/google/gemini-4-hydrogen.toml` and `models/anthropic/claude-sonnet-5.toml` at models.dev commit `67203b3a337288ec4ca6b3d6945699716529f439`; actual combined JSON ingestion has not yet been qualified.

The extraction journal is atomic per batch, keyed by delta receipt, with digest-checked events; restart/replay avoids duplicate proposals. Backups cover these tables. It is not a reviewed current-state knowledge index. Tests `node --test test/knowledge-extract.test.mjs` use pure fixtures and a SQLite storage-boundary fixture; full archive-to-extraction integration and live acquisition remain required. No scheduler activated. Runner sequence: collect, diff, extract, then review counts/health and backup; never label a zero-success acquisition as a successful refresh.
