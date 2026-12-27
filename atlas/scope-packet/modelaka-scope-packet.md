# Modelaka Atlas scope decision packet

Status: DECIDED on 2026-12-27. Sections 1 to 11 and both JSON files are the proposal as it was submitted and are kept unchanged as history, including their `proposed` status. The addendum records the decision and supersedes them.

This packet holds two candidates: the recorded 10-leaf candidate of 2026-12-25 (sections 1 to 7, kept as history) and a concrete next candidate of 2026-12-27 (section 10), which the recommendation and the sponsor sentence refer to.

Definition used throughout: `integrated` means only "source present on main". The shared Atlas methodology has no stricter written definition. It does not mean tested in CI, qualified, accepted or released.
Prepared by an agent for issue #10 on 2026-12-27. Register under review: `atlas/model.json` at PR #31 head `8ed1b801e2384a26f2f457b5f5c25ca7966e5c6c`.

## 1. Scope and denominator

- Scope ID: `modelaka-atlas-candidate-2026-12-25` (status proposed, first version, no previous scope).
- Denominator: 10 leaves (5 families x 2 features, one implicit capability per family).
- Source revision of the register: `cb9e84d318b7b148d77224fed48fb0294cdfec01` (2026-12-25). Checked also against origin/main `73c9ace13ce9c592b6bb856878b3d5c0598226d4` (2026-12-27).
- Machine-readable rows: `modelaka-scope-packet.json` (10 rows).

## 2. Counts

| State | Recorded | Proposed |
|---|---|---|
| unknown | 2 | 2 |
| missing | 0 | 0 |
| designed | 0 | 0 |
| implemented | 0 | 0 |
| integrated | 8 | 8 |
| qualified | 0 | 0 |
| released | 0 | 0 |
| Total | 10 | 10 |

Provisional ratios (unknown stays in the denominator):

- Implementation = (implemented + integrated + qualified + released) / total = 8/10 = 80% (provisional).
- Accepted = (qualified + released) / total = 0/10 = 0% (provisional).
- Released = released / total = 0/10 = 0% (provisional).

Leaves: ID-01, INT-01, INT-02, COV-01, COV-02, EVD-01, API-01, API-02 = integrated. ID-02, EVD-02 = unknown.

State judgment: "integrated" is kept for the 8 leaves in the only sense the register uses (source present on main, not acceptance); the shared model defines nothing stricter. The evidence is source plus test definitions; the only executed tests are local agent runs (section 6). No leaf has an acceptance criterion, so none can be called qualified. ID-02 stays unknown (v0.3.0 data has no exact canonical mapping). EVD-02 stays unknown (its evidence is stale and the archive slice is not shown as delivered).

## 3. Denominator change history

Single version. `previousId` is null, so there is no earlier denominator and no expansion or reduction to explain. If the sponsor chooses the revision below, the next scope would be a new versioned ID and this one stays as history.

## 4. Ownership and dependency findings

- All 10 leaves are owned by issue #10 in nomed/modelaka; no leaf names a dependency (all empty). Nothing is counted twice.
- Omitted shipped scope. origin/main is far ahead of the baseline. These capabilities exist on main, are not in release v0.3.0, and match no leaf: Knowledge Foundation source (K01 registry, K10 live two-cycle evidence, K11 quality and evidence debt, K12 versioned distribution contract), comparative and lifecycle Explorer views, expanded guidance (16 models, 57 recommendations vs 12 and 45), a containerized knowledge runner with a suspended Kubernetes chart, and a signed image digest record. K01-K12 are tracked by issue #29, which is still open; their source is integrated on main as pilots (for example knowledge/archive.mjs, collect, delta, extract, profiles, benchmarks, recommend, maintenance, quality, contract). #29 is in the same product, so these can be Modelaka leaves; section 10 decides each one.
- EVD-02 overlaps #29 and cites "K01 unmerged candidate #30"; #30 merged on 2026-12-27.

## 5. Freshness

- Register evidence is dated 2026-12-25 at `cb9e84d`; origin/main moved on 2026-12-27 (many merged PRs, #30-#48). Every leaf is assessed at the older baseline.
- The feed marks itself current only because it has no progress snapshot yet (`progress.latest` null).
- No release newer than v0.3.0 (2026-12-23) exists.

## 6. Qualification receipts (all LOCAL, agent-run, 2026-12-27)

- Tests: Node v22.23.2. At `cb9e84d`: `node --test test/*.test.mjs` 84/84 pass; `node scripts/validate.mjs` (offline) OK, 10 harnesses, 321 entries. At `73c9ace`: 184 tests, 179 pass, 0 fail, 5 skipped; validate OK. `validate.mjs --online` not run.
- Atlas qualifier `atlas/qualify.mjs`: pinned shared blobs verified; 28 routes, 168 renders (EN/IT x light/dark/system), static anchor and focus checks pass.
- Browser and accessibility: Google Chrome 159 via Playwright 1.60, axe-core 4.14.1, shared UI pinned at Two `99fbe0e3b7b26804b9745be8c608ad6e3cf46727`, local server on loopback, preview built from the PR #31 model. Matrix: desktop 1280x800 and mobile 390x844 (emulated touch) x EN/IT x light/dark, 13 routes each including deep links = 104 axe runs.
  - 104 runs reported one issue each, all `region` (moderate) on the local harness "candidate, not published" note outside a landmark. That note belongs to the local test wrapper, not to the shared UI. No violation from the shared UI.
  - `color-contrast` was "needs review" in 56 runs: contrast is not conclusively verified.
  - No horizontal overflow at either width. Tab order is logical; focus ring visible (3px outline); skip to main works; language and theme toggles work by keyboard and language persists across reload.
  - Deep links: valid feature, family and capability links load and survive reload; unknown feature, family and route fail safely with a message or fall back to the overview. Filter form submits by Enter.
  - Overview shows "Built 8 of 10", "Accepted 0 of 10", "Released 0 of 10", "Unknown 2" and a proposed warning; no percentage is displayed while the scope is proposed.
  - Feeds: old date, future date, scope or revision mismatch show "may be out of date"; unknown state value, invalid JSON, truncated JSON and missing feed fail closed with an unavailable message; an empty register shows "not computable".
  - Console: no page errors; only 404 resource entries (the one attributed to a URL was the deliberately removed feed).
- Defects found: none in the shared UI. Harness-only `region` note above. Nothing was fixed in PR #31.

## 6b. CI runner diagnosis (read-only) and re-run outcome

The three PR #31 checks of 2026-12-25 failed within about 2 seconds with an account-level job-start failure; no steps ran. Workflows on main and other branches on 2026-12-27 succeeded, so the failures were not a workflow or runner-label defect. The coordinator re-ran the three checks (attempt 2, head `8ed1b801e2384a26f2f457b5f5c25ca7966e5c6c`). Outcome read on 2026-12-27 (not re-run by this agent):

- run 51737252735, Atlas register qualification: completed, success.
- run 51737246193, Atlas register qualification: completed, success.
- run 51737252755, validate: completed, success.

Native CI on the PR #31 head is therefore green on all three checks. A green native CI is not scope acceptance. This agent made no workflow or settings change.

## 7. Outstanding qualification gaps

1. Native CI for PR #31: see section 6b (re-run outcome).
2. Screen-reader test (VoiceOver or NVDA) has not been run.
3. Manual colour-contrast review (axe incomplete in 56 runs).
4. Anonymous denial and authenticated portal access cannot be tested locally and are not tested.
5. Real touch devices, Firefox and Safari not tested (Chrome emulation only).
6. The portal adapter path was not exercised; the preview is not published.
7. No acceptance criteria exist for any leaf; no consumer-side acceptance receipts.
8. EVD-02 evidence must be refreshed against main.

## 8. Recommendation on the 2026-12-25 candidate

Do not accept the 10-leaf candidate as it stands: it is stale against main (section 5), omits shipped reader capabilities (section 4) and has no acceptance criteria. Replace it by the candidate in section 10, which keeps all 10 IDs.

## 9. Gaps closed or open after the CI re-run

Closed: native CI on the PR #31 head (3 of 3 success). Open: items 2 to 8 of section 7.

## 10. Next candidate scope `modelaka-atlas-candidate-2026-12-27` (PROPOSED)

Re-baselined on freshly fetched origin/main `73c9ace13ce9c592b6bb856878b3d5c0598226d4` (2026-12-27). Previous scope: `modelaka-atlas-candidate-2026-12-25` (left intact as history). Rows, owners, dependencies, acceptance criteria (all marked proposed), evidence at the main revision, states and gaps: `modelaka-scope-packet-2026-12-27.json`.

### Denominator and counts

Denominator: 15 leaves (10 kept, 5 added, 0 removed). Dependencies: none recorded, so nothing is counted twice; Five and Two are not dependencies of any leaf.

| State | Count |
|---|---|
| unknown | 1 |
| integrated | 14 |
| implemented, qualified, released, missing, designed | 0 |
| Total | 15 |

Provisional ratios: implementation 14/15 = 93.3%; accepted 0/15 = 0%; released 0/15 = 0%. These are provisional while the scope is proposed. The implementation ratio counts source present on main only.

### Added, removed and changed against 2026-12-25

| ID | Change | Notes |
|---|---|---|
| EVD-03 | added | K01 source registry: rights and freshness of sources. |
| INT-03 | added | Comparison for one exact workload (K06 profiles, K07 benchmarks, comparative Explorer). |
| COV-03 | added | Dated provider model lifecycle view. |
| COV-04 | added | K11 data quality and evidence debt view. |
| API-03 | added | K12 versioned public knowledge contract. |
| none | removed | All 10 IDs kept. |
| EVD-02 | changed | Unknown to integrated: archive source now on main; extended with K03, K04, K10. |
| ID-02 | changed | Stays unknown; K08 review queue folded in; still no exact binding in data. |
| INT-01 | changed | Extended with K09 recommend and guidance growth (12 to 16 models, 45 to 57 recommendations). |
| INT-02 | changed | Extended with the model-intelligence audit. |
| EVD-01 | changed | Extended with K05 extraction. |
| ID-01, COV-01, COV-02, API-01, API-02 | unchanged | New acceptance criterion and main-revision evidence only. |

### Decisions on capabilities omitted from the 2026-12-25 candidate

- Knowledge registry (K01): new leaf EVD-03.
- Archive, collectors, change detection, maintenance (K02, K03, K04, K10): extension of EVD-02. Internal pipeline steps, not separate reader features.
- Extraction (K05): extension of EVD-01. Identity review queue (K08): extension of ID-02.
- Profiles and benchmarks (K06, K07) and comparative Explorer: new leaf INT-03.
- Lifecycle: new leaf COV-03. Quality and evidence debt (K11): new leaf COV-04. Versioned knowledge contract (K12): new leaf API-03.
- Recommendation engine (K09) and guidance growth: extension of INT-01. Growth in data volume is not a leaf.
- Kubernetes chart, container runner, signed image digest: out of scope. Deployment candidate, suspended by default, no storage qualified, operating tooling and not a reader capability; tracked under #29 (K10) and the Five deployment.
- Browser QA script and run scripts: out of scope, internal tooling.

### Freshness and gaps of the new candidate

- Evidence date 2026-12-27 at main 73c9ace; no release newer than v0.3.0 and none of the five added leaves or the extensions is in a release, so released stays 0.
- Local test run only (184 tests, 179 pass, 0 fail, 5 skipped); executed by an agent, with no per-leaf acceptance receipt.
- Explorer comparison, lifecycle and evidence views were not browser-tested; the local browser run covers the Atlas UI only.
- Screen reader, manual contrast, portal access and real-device gaps from section 7 remain.
- Every acceptance criterion is proposed and needs sponsor approval before any state above integrated can be claimed.

## 11. Sentence for sponsor approval

"I approve scope `modelaka-atlas-candidate-2026-12-27` as the next proposed Modelaka Atlas scope with a denominator of 15 leaves, replacing `modelaka-atlas-candidate-2026-12-25`, with its acceptance criteria still to be reviewed; I do not accept the scope as complete, and I keep PR #31 unmerged and the feed unpublished."

## Addendum: scope accepted (draft register prepared)

Scope `modelaka-atlas-candidate-2026-12-27` (15 leaves) was accepted by sponsor decision 2026-12-27, relayed. The sponsor was asked whether to approve the total of 15 as official and approved it, so the decision goes further than the wording proposed in section 11. It accepts the scope and denominator only: no leaf is accepted, qualified or released. `atlas/model.json` on branch `work/10/atlas-accepted-draft` now carries those 15 leaves at main `73c9ace13ce9c592b6bb856878b3d5c0598226d4`: 14 integrated, 1 unknown (ID-02), none promoted. Integrated means only that the cited source is present on main. Acceptance criteria stay proposed. The 2026-12-25 register is kept byte-identical in `atlas/history/`. This addendum does not authorize publication.
