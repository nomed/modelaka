# EVD-02 · Linux archive recovery receipt

On 2026-12-28, Linux x86_64 with Node.js v24.19.0 ran these checks on clean
revision `0a75e1ed4d8c48d4515fc46d138fa4c7410c4cb7`.

```sh
node --test test/knowledge-archive.test.mjs test/knowledge-collect.test.mjs test/knowledge-delta.test.mjs test/knowledge-maintenance.test.mjs test/knowledge-container.test.mjs
```

All 29 tests passed. None failed, skipped or were cancelled.

## Collection and recovery

The locked maintenance CLI used a private temporary directory outside the
checkout. A temporary Node preload replaced global fetch in process, with no
network fallback. It returned the JSON fixtures from
`test/knowledge-maintenance.test.mjs` (`model(100)` and `npm` with the fixture
ETags). The CLI records attempts in its normal `live` mode even though both
responses were synthetic.

1. With the preload active, `sh scripts/run-knowledge.sh --directory "$state"`
   returned 0 and recorded `ok` with two HTTP 200 responses. The first profile
   read established the baseline for `lab/m`.
2. With the preload returning HTTP 503 for the catalog and 200 for npm,
   `sh scripts/run-knowledge.sh --directory "$state" --backup` returned 1 as
   expected. The receipt was `degraded` with a verified backup. The catalog
   attempt recorded `http` with no evidence ID. The last successful attempt,
   including its timestamp and evidence ID, remained unchanged. The repeated
   npm response reused its evidence.
3. After the wrapper exited, the backup database was copied to a fresh private
   directory as `archive.db`. Each profile read used a separate process running
   `node scripts/profiles-knowledge.mjs --archive "$db" --model lab/m` against
   the baseline, the degraded archive and finally the restored copy.

All three complete profile objects matched. Both later reads showed the 503
as the latest attempt. On both databases, `EvidenceArchive.verify()` passed
SQLite integrity and foreign key checks, blob size and SHA-256 checks, and
evidence identity checks. Each contained 4 attempts, 2 evidence records and
2 blobs. Both terminal maintenance receipts matched their original CLI output
on each database. The snapshot precedes the separate backup status entry.

## Digest comparison

SHA-256 over UTF-8 `JSON.stringify` output without a trailing newline gave
the following values. For profile `p`, the result input was
`[p.canonicalModelId,p.presence,p.fields.map(f=>[f.predicate,f.state,f.value])]`.
This retains the reported context limit and name while excluding run IDs,
timestamps and source health, which were checked separately.

| Profile read | Result SHA-256 |
| --- | --- |
| After collection | `31034f2c7adf2297a1d120127371257d5b106d59c596ed065177b36eb13492a1` |
| Replay after failure | `31034f2c7adf2297a1d120127371257d5b106d59c596ed065177b36eb13492a1` |
| Restored replay | `31034f2c7adf2297a1d120127371257d5b106d59c596ed065177b36eb13492a1` |

The content input was the array of `[source,digest]` pairs from
`SELECT source,digest FROM evidence ORDER BY source`. Both the degraded
archive and the restored copy yielded
`9609b66b5e4564676c2f1ba8d683d26dc0ae5695a26f5c5be0cd304bd1fa0ebe`.
This covers both stored sources. The profile result covers only the catalog.

The exercise checks local logical recovery. It does not establish byte-identical
SQLite files, live source availability, scheduled operation, container deployment
or off-host disaster recovery. No acceptance or release decision is recorded.
