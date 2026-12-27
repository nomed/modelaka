# Model intelligence — evidence-first acceptance design

Date: 2026-12-27. Baseline: cb9e84d318b7b148d77224fed48fb0294cdfec01.
Owner issue: #27; dependency and canonical knowledge architecture: #29 (K06–K09).
This document is an audit and proposed evaluation protocol, not a second model registry.

## MI-01 findings

The existing guidance schema permits only vendor-guidance, with sources and review date at profile level. It cannot attribute a claim to an individual source span, record a measured result or represent lifecycle and migration constraints. The 12 profiles / 45 recommendations cover 25 of 171 exact query cells; 0 verified exact harness bindings. Coverage is not accuracy.

Opus 5.5 has three complex/quality recommendations (migration, review, refactoring), all with null effort, reviewed 2026-12-07. Opus 5.6 is observed in Claude Code 2.1.354 but has no guidance. Claude Code 2.1.280 exposes an Opus 5.5 selector, not a verified binding. The unversioned opus alias is not an immutable model identifier.

## First evidence review: Opus

Reviewed 2026-12-27; vendor documentation only, not operational validation.

- https://www.anthropic.com/claude-opus-5-5 — release 2026-09-22, vendor-reported comparison to earlier models; no ART workload result.
- https://www.anthropic.com/claude-opus-5-6-and-sonnet-5-6 — release 2026-12-21; vendor reports stronger coding and source checking than 5.5, same per-token price. This does not establish lower cost per successful task.
- https://platform.claude.com/docs/en/models/opus-5-6/migration-guide — migration compatibility, default effort changes from high to medium, account-specific reasoning blocks and data retention constraints.
- https://platform.claude.com/docs/en/models/opus-5-6/whats-new-opus-5-6 — retention requirements and breaking changes for earlier turns, schemas and tool configuration.

Candidate workload hypotheses: 5.6 for complex multi-file migration, debugging, architecture, review and long-running agentic work; 5.5 retained for pinned baselines and compatibility. Sonnet 5.6 is a comparator, not presumed inferior on every task. None is operationally recommended solely from this audit. Actual eligibility, retention policy and tool compatibility must be established before execution.

## MI-02–MI-10 delivery alignment

| Work | Existing owner | Acceptance |
|---|---|---|
| MI-02 capability taxonomy | K06 | Distinguish intrinsic model capabilities, provider configuration, harness and task suitability |
| MI-03 lifecycle | K03/K06 | Dated release, replacement, availability and retirement claims with provenance; no deletion of historical versions |
| MI-04 suitability | K09/#27 | Claim-level sources, explicit workload conditions and counterexamples, no forced coverage |
| MI-05 comparisons | K07/K09 | Compare matched workload, harness, effort and tool budget; uncertainty visible |
| MI-06 evidence | K01/K02/K05 | Immutable source reference, digest where permitted, observed/reviewed dates, extraction lineage and license |
| MI-07 evaluation | K07 | Reproducible task suite and raw outcomes, not a universal score |
| MI-08 Two contract | K09 plus Two owner | Modelaka supplies evidence; Two owns actual cost, eligibility, capacity and budgets; execution policy stays in harness |
| MI-09 Explorer | #27 after K09 | Show source and confidence per claim, gaps and alternatives |
| MI-10 editorial | #10 | Website/Book/Atlas describe only evidenced capabilities |

## Pilot workload evaluation

Proposed, not executed. Compare pinned Opus 5.5, Opus 5.6 and Sonnet 5.6 on identical immutable task snapshots: multi-file API migration, failing integration test diagnosis, architecture decision with constraints, review with seeded defects, scoped implementation, and bounded documentation. Include representative ART tasks only after data rights and retention requirements are confirmed.

Record model ID and verified binding, harness version, effort (provider-native and explicit), tool permissions, token/time budget, prompts and task fixture hashes, run ID, outcome, hidden-test results, reviewer rubric, retries, input/output/cache tokens and billed cost if known. Run at least five independent repetitions per configuration as an exploratory pilot, disclose sample size and uncertainty. Do not equate effort labels across providers. Separate failed executions from missing evidence; include all attempts in cost per accepted result. Use identical acceptance criteria, blinded review where practical and no benchmark contamination.

Evidence categories: unknown, vendor assertion, independent measurement, reproduced measurement, operational observation. They are provenance categories, not an automatic numeric ranking. A measurement is scoped to the specific configuration and task; independent and operational evidence may conflict. Preserve conflicts and freshness. No fabricated scores, automatic escalation or recommendation based solely on a brand tier.

Decision output should provide eligible candidates, conditions, source links, measured tradeoffs if available, unknowns and explicit reason for abstention. Two supplies account entitlement, policy, budget and capacity; no account inference from selector names. The least-cost accepted result is a policy objective subject to quality/risk constraints, not a universal model ranking.

## Gate

Do not change generated api.json manually, create a parallel archive, claim a verified binding, purchase probes or publish a release. K01 PR #30 remains independent. Before changing guidance, qualify the canonical generation path and ensure individual recommendation provenance is supported; until then the audit is a design input, not a production classification update.
