# Modelaka Atlas — M05 candidate

`model.json` is the bilingual capability inventory in the shared `atlas-ui-model-v1` format. It is not a second catalog of models or a second Knowledge Foundation register. The five reader steps index the same capabilities. The scope is `modelaka-atlas-candidate-2026-12-27` with status accepted and a denominator of 15 leaves. The sponsor approved the total of 15 as official on 2026-12-27; that decision was relayed to issue #10. It accepts the scope and its denominator only, not any leaf. The catalog release and publication of the Atlas feed are separate.

Evidence revision: main `73c9ace13ce9c592b6bb856878b3d5c0598226d4` (2026-12-27). Published catalog: [v0.4.0](https://github.com/nomed/modelaka/releases/tag/v0.4.0), source `e81c62340fd5127affdba87d6fe86957e207dcd4`. See the [verification and rollback receipt](../docs/evidence/2026-12-28-v0.4.0.md). Integrated means only that the cited source is present on main; it is not a test-execution receipt. Ten leaves are released, four are integrated and one (ID-02) is unknown, so the generator yields implemented 14/15, accepted 10/15, released 10/15. The sponsor approved the [acceptance criteria](acceptance/modelaka-acceptance-criteria-2026-12-28.md) on 2026-12-28. On the same day the sponsor [accepted](https://github.com/nomed/modelaka/issues/10#issuecomment-8138110303) ID-01, EVD-01, EVD-03 and API-02 at `b3fc9b769657603c49286a0ecfb323393fa7b61f`, on [recorded receipts](https://github.com/nomed/modelaka/issues/10#issuecomment-8136665879), and then [accepted](https://github.com/nomed/modelaka/issues/10#issuecomment-8138356097) INT-01, INT-02, COV-01, API-01 and API-03 at `e87d2d144e006a83a801b502cb5d3e65c0572f21`, on [their receipts](https://github.com/nomed/modelaka/issues/10#issuecomment-8138342859). The sponsor also [accepted EVD-02](https://github.com/nomed/modelaka/issues/10#issuecomment-8140243450) at `8b6548d1775ad4aa47d820bd4c9928152bbea7f4` on the [Linux recovery receipts merged in #58](../docs/evidence/2026-12-28-archive-recovery-8b6548d.md). After #56 changed evidence files, the sponsor [reaccepted](https://github.com/nomed/modelaka/issues/10#issuecomment-8140287300) ID-01, INT-01, EVD-01, EVD-03, API-01, API-02 and API-03 at `8b6548d1775ad4aa47d820bd4c9928152bbea7f4` on [new receipts](https://github.com/nomed/modelaka/issues/10#issuecomment-8140036330). INT-02 and COV-01 retain their acceptance at `e87d2d1`. Those ten cite the revision they were accepted at instead of the evidence revision above, and go back to review if a file listed as their evidence changes; that check is made by hand, no test enforces it. The earlier ten-leaf candidate `modelaka-atlas-candidate-2026-12-25` is kept unchanged in `atlas/history/model-modelaka-atlas-candidate-2026-12-25.json`. Source and published release stages are recorded independently; the release stages `qualified` and `deployed` remain null, as neither separate stage is established by the GitHub release. The site mirror is not the catalog release. No historical snapshots have been fabricated.

## Historical receipts for the 10-leaf candidate

Sections M05.2 to M05.5 describe `modelaka-atlas-candidate-2026-12-25` (10 leaves, PR #31). They are not evidence for the current 15-leaf register, and the linked preview does not show it. For the current register, a local run on 2026-12-27 covered 33 routes and 198 renders with the pinned shared renderer; this is a reported local run (PR #50), with no committed receipt.

## M05.2 — register qualification receipt

At candidate `c699ceb8b6eacc1270d5afbe96e6f6219822b266`, exact Git blob copies were verified in an isolated Node 22.16.0 runtime. The shared `model.mjs` blob is `3843877de4c4ee226e2f4a958bc830b1659f4d66`. `validate(model)` and `journeyProblems(model.journey)` both returned empty arrays. `node --test test/atlas-register.test.mjs`: 3/3 pass. `node --check atlas/qualify.mjs`: pass. Shared tally: 10 proposed leaves, 8 integrated, 2 unknown, 0 accepted, 0 released. These are register states, not product completion.

## M05.3 — shared renderer execution receipt

Executed the exact six shared modules fetched from Two at [`99fbe0e`](https://github.com/retex-iconic/two/tree/99fbe0e3b7b26804b9745be8c608ad6e3cf46727/packages/atlas-ui), verified against their Git blob IDs. Loaded the Modelaka candidate from PR #31 head `cac56438115befebb208d0c62e0b3d00c48e87d0`. The original shared `validate` and `journeyProblems` both passed. The original shared renderer completed all **168/168** combinations: 28 views × EN/IT × light/dark/system. No render exceptions, missing page shells, undefined placeholders, or missing localized feature names/criteria were found. No renderer source was copied into this repository.

## M05.4 — interactive review preview

A private interactive review preview is available in [Modelaka Atlas Review](https://chatgpt.com/space/page_6b2dfb64bddc81a4a1fcc0fba505e267). It embeds the original shared renderer, shell and CSS at the pinned revision and the PR #31 candidate register. It supports the existing navigation, feature drill-down, language and theme controls. The HTML artifact SHA-256 is `90b3cf1c46f3031652004da69b0d76ceb1719048d87f4b61d8f4b2c2316ae730` (112,169 bytes). This is a private review artifact, not a product deployment or browser acceptance receipt.

## Reproducible local qualification

The qualification driver now accepts either the Two repository root or its `packages/atlas-ui` directory. If the working tree is on another revision, it reads the pinned files from the local Git object database (fetching the exact commit if needed) without switching branches or changing the checkout. It verifies all six original Git blob IDs before import.

```sh
node --test test/atlas-register.test.mjs
node atlas/qualify.mjs /path/to/Two /tmp/modelaka-atlas-preview
python3 -m http.server 8000 --bind 127.0.0.1 --directory /tmp/modelaka-atlas-preview
```

Open http://127.0.0.1:8000/ locally. The output directory must not exist. The driver validates and renders all routes, feature pages, domain capability/evidence pages in EN/IT with light/dark/system options, checks that criteria render, and stages the unchanged shared UI for a **local-only** preview. Do not commit the staged shared UI or publish it.


## M05.5 — static interaction and accessibility audit

This audit covers the earlier 10-leaf candidate. The exact renderer output was additionally inspected across the 168 combinations of M05.3. Results: 3,576 anchors; all targets were either internal hash routes or HTTPS, and every internal route parsed to a declared Atlas route. No missing main landmarks or page headings, unnamed anchors/buttons, or missing localized feature names/criteria. All 36 rendered filter forms had three labelled controls each (108 controls total). Shared UI source confirms hash-change navigation, EN/IT and theme controls, filter submission, listener cleanup, and focus transfer to the main landmark after navigation. CSS includes responsive breakpoints and visible keyboard focus.

This is source/render-output static QA, not an actual browser, screen-reader, touch or viewport execution. The Space preview is interactive, but desktop/mobile visual acceptance and keyboard/screen-reader manual checks remain outstanding.

## Remaining qualification

- Browser QA on desktop/mobile, keyboard and screen-reader behavior, actual viewport screenshots and sponsor acceptance remain pending. The private preview linked above shows the earlier 10-leaf candidate, so it cannot serve for that review.
- Attach the receipts required by the approved acceptance criteria before any of the other five leaves is accepted. The denominator of 15 is accepted; further leaves need a new scope decision.
- Coordinate feed admission with the central Atlas owner; keep #29/#30 independent and link future accepted Knowledge Foundation evidence rather than maintaining a parallel K01–K12 inventory.
- Sponsor review before publication; verify current source revision and artifact digest before upload, preview/stable independently and signed-in portal routes after promotion. This change adds the Atlas register checks workflow, which runs the register tests and does not run the renderer; it does not change Website, Book, Explorer, permissions or publication.


## ART Projects preview bundle — whole-channel safety

The ART publisher atomically replaces the entire project channel; publishing only `feed/model.json` would remove the existing Website, Product Book and Explorer. Use the wrapper to rebuild the complete v0.3.0 Website/Book/Explorer bundle and append the canonical Atlas feed:

```sh
node scripts/build-art-preview.mjs ./release/api.json ./release/manifest.json /tmp/modelaka-art-preview
```

The two inputs are the `api.json` and `manifest.json` assets from the pinned [v0.3.0 release](https://github.com/nomed/modelaka/releases/tag/v0.3.0). The output directory must be new. The wrapper builds the complete site with the existing `build-site.mjs`, requires a root `index.html`, stages only `feed/model.json`, and verifies that the staged bytes equal `atlas/model.json`. It refuses to stage a feed-only directory.

**Publication is still gated.** An accepted scope is not a publication authorization. Publish only the complete site directory through the existing authorized preview process once the sponsor authorizes it; never the feed alone, and do not promote stable. No new publisher permission is added.
