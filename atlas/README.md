# Modelaka Atlas — M05 candidate

`model.json` is the proposed bilingual capability inventory in the shared `atlas-ui-model-v1` format. It is not a second catalog of models or a second Knowledge Foundation register. The five reader steps index the same capabilities. The scope is proposed, not a completion percentage.

Baseline main: `cb9e84d318b7b148d77224fed48fb0294cdfec01`. Published catalog: [v0.3.0](https://github.com/nomed/modelaka/releases/tag/v0.3.0), source `c743f300c5782145f6729c531c4469ae24bcb546`. Integrated denotes candidate assessment of source on main; no leaf is qualified or released by this editorial assessment. Source and published release stages are recorded independently; qualified runtime and deployment stages remain null. The site mirror is not the catalog release. No historical snapshots have been fabricated.

## M05.2 local receipt — 2026-12-25

At candidate `c699ceb8b6eacc1270d5afbe96e6f6219822b266`, the following exact Git blob copies were verified in an isolated Node 22.16.0 runtime:

| Input | Git blob SHA |
| --- | --- |
| atlas/model.json | 59911ef7fd39e2733be21e094b85c727d93335ec |
| test/atlas-register.test.mjs | 3b1bdf5b43e232e1f4d7cdc9328e71d53e6bdefe |
| atlas/qualify.mjs | f12baa9eceb38dc6855f17216316aebe3a7a6ebe |
| shared atlas-ui/model.mjs | 3843877de4c4ee226e2f4a958bc830b1659f4d66 |

Shared module source: [Two at 99fbe0e](https://github.com/retex-iconic/two/blob/99fbe0e3b7b26804b9745be8c608ad6e3cf46727/packages/atlas-ui/model.mjs), no fork or shared files committed to Modelaka. `validate(model)` and `journeyProblems(model.journey)` both returned empty arrays. `node --test test/atlas-register.test.mjs`: 3/3 pass. `node --check atlas/qualify.mjs`: pass. Shared tally: 10 proposed leaves, 8 integrated, 2 unknown, 0 accepted, 0 released. These are register states, not product completion.

Full shared renderer, browser and cumulative Modelaka tests were not run in this isolated copy; the complete private Two checkout is not mounted here. No claim of browser acceptance or feature-level acceptance.

## M05.3 — reproducible local preview

From an authorized Modelaka checkout of this PR, use a local checkout of Two containing the six shared Atlas UI files at commit `99fbe0e3b7b26804b9745be8c608ad6e3cf46727`. The driver verifies each original Git blob before import; it refuses changed renderer files.

```sh
node --test test/atlas-register.test.mjs
node atlas/qualify.mjs /path/to/Two/packages/atlas-ui /tmp/modelaka-atlas-preview
python3 -m http.server 8000 --bind 127.0.0.1 --directory /tmp/modelaka-atlas-preview
```

Open http://127.0.0.1:8000/ locally. The output directory must not exist. The driver validates and renders all routes, feature pages, domain capability/evidence pages in EN/IT with light/dark/system options, checks that criteria render, and stages the unchanged shared UI for a **local-only** preview. Do not commit the staged shared UI or publish it. The driver was syntax-checked; its full rendering execution is pending.

## Remaining qualification

- Confirm scope and individual state assessments against exact source, feature-level evidence and acceptance criteria. The initial ten leaves are not an exhaustive or approved denominator.
- Run the pinned renderer driver; qualify navigation, language, light/dark, keyboard and mobile in browser. Coordinate consumer admission with the central Atlas owner.
- Stage the feed through the existing build-site pipeline only after validation; do not fork shared UI.
- Keep #29/#30 independent; link future accepted Knowledge Foundation evidence rather than maintaining a parallel K01–K12 inventory.
- Sponsor review before publication; verify current source revision and artifact digest before upload, preview/stable independently and signed-in portal routes after promotion. No changes to website, Book, Explorer, CI, permissions or publication in this draft.
