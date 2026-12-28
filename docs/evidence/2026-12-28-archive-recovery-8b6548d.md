# EVD-02 · Archive recovery on 8b6548d

On 2026-12-28, all 29 required tests passed on Linux x86_64 with Node.js
v24.19.0 at `8b6548d1775ad4aa47d820bd4c9928152bbea7f4`. None failed,
skipped or were cancelled. The synthetic recovery check also passed.

## Reproduce the checks

Run from the repository root at this revision for the five suites. The
[recovery fixture](archive-recovery.mjs) can also run from a later checkout
containing both commits. It makes a temporary local Git clone for each pin,
checks out that commit, verifies the revision recorded by maintenance and
removes the clone and private state directories on exit. Use Linux with
Node.js 24, Git and flock. No server, credentials or remote fetch is needed.

```sh
node --test test/knowledge-archive.test.mjs test/knowledge-collect.test.mjs test/knowledge-delta.test.mjs test/knowledge-maintenance.test.mjs test/knowledge-container.test.mjs
node docs/evidence/archive-recovery.mjs 8b6548d1775ad4aa47d820bd4c9928152bbea7f4
node docs/evidence/archive-recovery.mjs 0a75e1ed4d8c48d4515fc46d138fa4c7410c4cb7
```

The last command independently repeated the synthetic check on the earlier
pin and passed. The [original receipt](2026-12-28-archive-recovery.md)
remains unchanged.

## What was compared

The fixture replaces fetch in process, with no network fallback. The catalog
URL `https://models.dev/catalog.json` returns 200 with ETag `"m100"`, then
503 with an empty body and no ETag. The npm URL
`https://registry.npmjs.org/%40openai%2Fcodex` returns 200 with ETag `"npm"`
both times. The locked `scripts/run-knowledge.sh` wrapper recorded an initial
`ok` cycle (exit 0), then a `degraded` cycle with `--backup` (expected exit 1).
Its normal `live` mode here used only synthetic responses.

| Profile CLI read for lab/m | Catalog health | Attempts | Evidence | Blobs |
| --- | --- | ---: | ---: | ---: |
| Initial collection | ok | 2 | 2 | 2 |
| Replay after 503 | error | 4 | 2 | 2 |
| Restored backup | error | 4 | 2 | 2 |

On each pin, the **complete nested `profile` objects** from
`scripts/profiles-knowledge.mjs` were deeply equal across all three reads.
The full CLI responses differed. The top-level `sourceStatus` retained the
same `lastSuccess` while its latest attempt became an HTTP 503 error with
no evidence ID. This also clarifies the comparison in the original receipt.

Both pins produced the same SHA-256 values at all three stages. Inputs use
UTF-8 `JSON.stringify` without a trailing newline.

- **Profile result** — `31034f2c7adf2297a1d120127371257d5b106d59c596ed065177b36eb13492a1`
  for `[p.canonicalModelId,p.presence,p.fields.map(f=>[f.predicate,f.state,f.value])]`,
  where `p` is the catalog profile.
- **Stored content** — `9609b66b5e4564676c2f1ba8d683d26dc0ae5695a26f5c5be0cd304bd1fa0ebe`
  for the array of `[source,digest]` pairs from both evidence records ordered by source.

Maintenance verified the backup. The fixture copied it to a fresh directory
and reopened it through the profile CLI and archive API. At every stage
`EvidenceArchive.verify()` passed SQLite integrity, foreign key, blob length,
blob hash and evidence identity checks. Both terminal maintenance receipts
matched the CLI records after restore.

This checks local logical recovery. It does not test live availability,
scheduled collection, container deployment or off-host recovery.
