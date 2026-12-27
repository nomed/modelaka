# Modelaka Atlas scope decision packet

Status: PROPOSED. Nothing in this packet accepts the scope. All percentages are provisional.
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

State judgment: "integrated" is kept for the 8 leaves in the sense the register uses it (source on main, not acceptance). The shared model defines no stricter meaning. The evidence is source plus test definitions; the only executed tests are local agent runs (section 6). No leaf has an acceptance criterion, so none can be called qualified. ID-02 stays unknown (v0.3.0 data has no exact canonical mapping). EVD-02 stays unknown (its evidence is stale and the archive slice is not shown as delivered).

## 3. Denominator change history

Single version. `previousId` is null, so there is no earlier denominator and no expansion or reduction to explain. If the sponsor chooses the revision below, the next scope would be a new versioned ID and this one stays as history.

## 4. Ownership and dependency findings

- All 10 leaves are owned by issue #10 in nomed/modelaka; no leaf names a dependency (all empty). Nothing is counted twice.
- Omitted shipped scope. origin/main is far ahead of the baseline. These capabilities exist on main, are not in release v0.3.0, and match no leaf: Knowledge Foundation source (K01 registry, K10 live two-cycle evidence, K11 quality and evidence debt, K12 versioned distribution contract), comparative and lifecycle Explorer views, expanded guidance (16 models, 57 recommendations vs 12 and 45), a containerized knowledge runner with a suspended Kubernetes chart, and a signed image digest record. K01-K12 are owned by open issue #29 (not completed: K02-K09 not evidenced as merged PRs); they should stay owned there and be referenced, not re-counted here.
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

## 6b. CI runner diagnosis (read-only)

The three PR #31 checks of 2026-12-25 failed within about 2 seconds with the message that the job was not started because the account was locked for a billing reason; no steps ran. Workflows on main and other branches on 2026-12-27 succeed, so the lock appears cleared and the failures are stale, not a workflow or runner-label defect. Exact action for a repository admin: confirm the account billing state, then re-run the three failed checks on PR #31 (or push a commit there). Not done by this agent: re-running is out of its remit and no workflow or settings change was made.

## 7. Outstanding qualification gaps

1. Native CI for PR #31 has not passed (action above).
2. Screen-reader test (VoiceOver or NVDA) has not been run.
3. Manual colour-contrast review (axe incomplete in 56 runs).
4. Anonymous denial and authenticated portal access cannot be tested locally and are not tested.
5. Real touch devices, Firefox and Safari not tested (Chrome emulation only).
6. The portal adapter path was not exercised; the preview is not published (adminops-only path preserved).
7. No acceptance criteria exist for any leaf; no consumer-side acceptance receipts.
8. EVD-02 evidence must be refreshed against main.

## 8. Recommendation to the product owner

REVISE. Do not accept the 10-leaf scope as it stands. Corrections named:

1. Re-baseline the register to current origin/main and refresh the evidence date.
2. Replace EVD-02 evidence (K01 merged) and decide whether the archive leaf stays or moves under #29.
3. Decide whether the shipped Knowledge, comparative Explorer and guidance capabilities become new leaves (new denominator, new scope ID) or stay explicitly out of scope with a recorded reason.
4. Write an acceptance criterion for each leaf, so qualified is reachable.
5. Close the qualification gaps in section 7 before any state above integrated is claimed.

Until then, report 8/10 implementation (80%, provisional), 0% accepted, 0% released.

## 9. Sentence for sponsor approval

"I do not accept scope `modelaka-atlas-candidate-2026-12-25` as it stands; I approve preparing a revised, re-baselined Modelaka scope with acceptance criteria and an explicit decision on the omitted Knowledge Foundation, Explorer and guidance capabilities, and I keep PR #31 unmerged and the feed unpublished until I approve the revised denominator."
