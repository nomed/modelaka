# Modelaka acceptance criteria

**Status: APPROVED** by the sponsor on 2026-12-28 ([decision](https://github.com/nomed/modelaka/issues/10#issuecomment-8136007767)). Owner issue: [#10](https://github.com/nomed/modelaka/issues/10). Prepared 2026-12-28 against main `6c6b427`.

This sets how each of the 15 functions in the accepted Atlas scope is judged. It accepts no function by itself. Later acceptance decisions are recorded in `atlas/model.json` and on the owner issue.

## Decision

The sponsor approved the common rules and all 15 criteria. `atlas/model.json` carries the same wording, and a test keeps the two equal.

The approval refers to commit `31cf026`. The criteria and common rules are unchanged since then. Later edits touch only the status text and the checks for COV-01 and API-02, which gained the tests they lacked.

Receipts are collected next, and the product owner accepts functions one at a time.

## Common rules

1. **Exact revision.** Acceptance names one full commit. All checks run on that commit.
2. **Receipt.** Automated checks are proved by a link to a successful CI run on that commit. A local run is useful preparation, not a receipt.
3. **Nothing skipped.** A skipped test proves nothing. Tests that need Linux are proved on Linux.
4. **A person looks at pages.** Functions with a page also need a recorded reader check: desktop and mobile width, keyboard only, English and Italian, with date, browser and result.
5. **The product owner decides.** An agent may collect receipts and recommend. It never accepts.
6. **Acceptance can lapse.** If a file listed as evidence for the function changes, the function goes back to review for the new commit.
7. **Released is a further step.** It requires the accepted behaviour in a published release. Release v0.3.0 predates the `knowledge/` files, so functions that depend on them cannot be released from it.

## Where each function stands

Results are from a local dry run on 2026-12-28 (Node 22, macOS), so they are not receipts. They describe commit `6c6b427`, not the evidence revision `73c9ace` that the register cites. The [receipts record](https://github.com/nomed/modelaka/issues/10#issuecomment-8136665879) and the [later one for five functions](https://github.com/nomed/modelaka/issues/10#issuecomment-8138342859) supersede the last column for those functions. After #56, the [new receipts](https://github.com/nomed/modelaka/issues/10#issuecomment-8140036330) supersede the earlier ones for the [seven functions reaccepted at `8b6548d`](https://github.com/nomed/modelaka/issues/10#issuecomment-8140287300). For EVD-02, see the [recovery receipts](../../docs/evidence/2026-12-28-archive-recovery-8b6548d.md) and [sponsor acceptance](https://github.com/nomed/modelaka/issues/10#issuecomment-8140243450).

| Function | Dry run | Still needed for acceptance |
| --- | --- | --- |
| ID-01 Native selectors | Holds | CI receipt |
| ID-02 Exact model binding | **Does not hold** | A first reviewed exact binding |
| INT-01 Sourced task candidates | Holds | CI receipt |
| INT-02 Guidance gaps | Holds with revised wording | CI receipt |
| INT-03 Compare for one workload | Automated part holds | CI receipt, reader check |
| COV-01 Agent releases | Holds with revised wording | CI receipt |
| COV-02 Explore coverage | Automated part holds | CI receipt, reader check, accessibility scan |
| COV-03 Model lifecycle | Automated part holds | CI receipt, reader check |
| COV-04 Quality and evidence debt | Automated part holds | CI receipt, reader check |
| EVD-01 Provenance | Holds | CI receipt |
| EVD-02 Durable archive | **Partly shown** | Linux receipt, replay and restore record |
| EVD-03 Source rights and freshness | Holds with revised wording | CI receipt |
| API-01 Versioned artifacts | Holds for v0.3.0 | CI receipt, checksum record |
| API-02 Identity apart from account access | **Partly shown**; the missing test was added afterwards | CI receipt |
| API-03 Public knowledge contract | Holds with revised wording | CI receipt |

## Approved criteria

"Change" compares each criterion with the wording `atlas/model.json` had before this approval.

### ID-01 Catalog native selectors by agent and version

- **Criterion (EN):** Every catalog row passes offline validation and names at least one source. A row tied to a version names exactly one agent version. A row without a version is never presented as an exact match.
- **Criterio (IT):** Ogni riga del catalogo supera la validazione offline e indica almeno una fonte. Una riga legata a una versione indica una sola versione dell'agente. Una riga senza versione non viene mai presentata come corrispondenza esatta.
- **Checks:**
  - `node scripts/validate.mjs` exits 0
  - `node --test test/validate.test.mjs`: 0 failed, 0 skipped
- **Dry run:** 321 rows across 10 agents, 0 without a source, 0 with several versions. 34 have no version and none of them is exact.
- **Change:** States what happens to rows without a version, which the current wording leaves open.

### ID-02 Verify an exact canonical model binding

- **Criterion (EN):** At least one exact binding, reviewed by a person against the vendor's own documentation, is present in released data with its verification date and method. The review queue never promotes a binding by itself.
- **Criterio (IT):** Almeno una corrispondenza esatta, controllata da una persona sulla documentazione del fornitore, è presente nei dati rilasciati con data e metodo di verifica. La coda di revisione non promuove mai una corrispondenza da sola.
- **Checks:**
  - Count of `kind: exact` rows in the released `api.json` is at least 1
  - `node --test test/knowledge-identity.test.mjs`: 0 failed, 0 skipped
- **Dry run:** 0 exact bindings, both on main and in v0.3.0. The queue tests pass. The function stays `unknown`.
- **Change:** Same bar, clearer wording. Lowering it to "the queue works" would accept a verification that has never happened.

### INT-01 Find sourced task candidates

- **Criterion (EN):** For every task, complexity and priority, the search returns only candidates with at least one source and a review date (`reviewedOn`), or an empty result. No candidate carries a rating without a source.
- **Criterio (IT):** Per ogni attività, complessità e priorità, la ricerca restituisce solo candidati con almeno una fonte e una data di revisione (`reviewedOn`), oppure un risultato vuoto. Nessun candidato ha un giudizio senza fonte.
- **Checks:**
  - `node scripts/find-models.mjs <task> <complexity> <priority>` over all 171 combinations
  - `node --test test/discover.test.mjs test/discovery-filters.test.mjs test/guidance-coverage.test.mjs`: 0 failed, 0 skipped
- **Dry run:** 57 results over the 171 combinations, all with a source and a date. 141 combinations are empty. The dry run called the search function directly, not the command 171 times.
- **Change:** The field is `reviewedOn`; the current wording says `reviewedAt`, which does not exist.

### INT-02 Inspect gaps in selection guidance

- **Criterion (EN):** The audit lists every combination without guidance by name and fills none of them. Any figure quoted in the documentation names the date and commit it was taken from.
- **Criterio (IT):** Il controllo elenca per nome ogni combinazione senza indicazioni e non ne riempie nessuna. Ogni numero citato nella documentazione indica la data e il commit da cui proviene.
- **Checks:**
  - `node scripts/selection-audit.mjs` lists 171 cases, and its totals add up to 171
  - `node --test test/selection-audit.test.mjs`: 0 failed, 0 skipped
- **Dry run:** 141 without guidance, 30 with guidance only, 0 with a binding. `docs/selection-audit.md` quotes 146 and 25 for `c936d80`, dated 2026-12-19.
- **Change:** The current wording requires the documents to match today's output. They are dated snapshots, so that would fail after every data change.

### INT-03 Compare candidates for one exact workload with evidence

- **Criterion (EN):** For one workload, the comparison shows only observations and costs reported for that same workload, each with its source. Missing evidence is shown as unknown, and no overall ranking is given.
- **Criterio (IT):** Per un carico di lavoro, il confronto mostra solo osservazioni e costi dichiarati per quello stesso carico, ciascuno con la sua fonte. L'evidenza mancante appare come sconosciuta e non viene data alcuna classifica generale.
- **Checks:**
  - `node --test test/knowledge-compare.test.mjs test/knowledge-measured-comparison.test.mjs test/knowledge-evaluation.test.mjs test/knowledge-benchmarks.test.mjs test/knowledge-profiles.test.mjs`: 0 failed, 0 skipped
  - Reader check: compare two candidates in the Explorer, and find one value shown as unknown
- **Dry run:** The tests pass. The reader check has not been done.
- **Change:** Adds the reader check.

### COV-01 Track versioned agent release metadata

- **Criterion (EN):** Every agent in `release-sources.json` has a committed record with its latest stable version, release date and check date. A failed check is recorded as unknown, never as "no new release".
- **Criterio (IT):** Ogni agente in `release-sources.json` ha un dato registrato con ultima versione stabile, data di rilascio e data del controllo. Un controllo fallito viene registrato come sconosciuto, mai come "nessuna novità".
- **Checks:**
  - `node scripts/release-check.mjs --offline` exits 0
  - `node --test test/releases.test.mjs test/release-metadata.test.mjs`: 0 failed, 0 skipped
  - The second file includes the test that every agent in `release-sources.json` has a committed record, added after the dry run
- **Dry run:** All 6 sources have a record, checked 2026-12-23.
- **Change:** The current wording runs `check-releases.mjs --offline`. That script ignores the option and queries the npm registry. The option belongs to `release-check.mjs`.

### COV-02 Explore catalog coverage interactively

- **Criterion (EN):** A reader can filter the catalog and always gets either results or an explained empty state. The page works by keyboard, at mobile width, in both languages, with 0 violations in an automated accessibility scan.
- **Criterio (IT):** Chi legge può filtrare il catalogo e ottiene sempre risultati oppure uno stato vuoto spiegato. La pagina funziona da tastiera, a larghezza mobile e in entrambe le lingue, con 0 violazioni in un controllo automatico di accessibilità.
- **Checks:**
  - `node --test test/explorer.test.mjs test/explorer-release.test.mjs test/discovery-filters.test.mjs`: 0 failed, 0 skipped
  - Accessibility scan recorded on the accepted commit
  - Reader check in two browsers, plus one pass with a screen reader
- **Dry run:** The tests pass. Only an earlier run in one browser is recorded; no screen reader or second browser.
- **Change:** Adds keyboard, mobile, languages, a second browser and a screen reader.

### COV-03 Show dated provider model lifecycle

- **Criterion (EN):** For each covered model, the page shows release, status, retirement and replacement claims with a date and a source. Earlier claims stay in the history. An earliest possible retirement date is not shown as a retirement date.
- **Criterio (IT):** Per ogni modello coperto, la pagina mostra rilascio, stato, ritiro e sostituzione con data e fonte. Le affermazioni precedenti restano nello storico. Una data minima di possibile ritiro non viene mostrata come data di ritiro.
- **Checks:**
  - `node --test test/knowledge-lifecycle.test.mjs test/explorer-comparison.test.mjs`: 0 failed, 0 skipped
  - Reader check: open one model with a retirement claim, and one without lifecycle data
- **Dry run:** 14 claims about 4 models, all with source and review date. The tests pass. The reader check has not been done.
- **Change:** Limits the promise to covered models. The current wording says "each model", but only 4 have claims.

### COV-04 Show data quality and evidence debt

- **Criterion (EN):** The quality report counts covered and empty combinations, guidance without claim-level evidence, and overdue reviews. The same input and date always give the same report. The page shows these figures in both languages.
- **Criterio (IT):** Il rapporto di qualità conta combinazioni coperte e vuote, indicazioni prive di evidenza puntuale e revisioni scadute. Gli stessi dati e la stessa data danno sempre lo stesso rapporto. La pagina mostra questi numeri in entrambe le lingue.
- **Checks:**
  - `node scripts/quality-knowledge.mjs <date>` run twice gives identical output
  - `node --test test/knowledge-quality.test.mjs test/explorer-evidence.test.mjs`: 0 failed, 0 skipped
  - Reader check: the page figures equal the report for the same date
- **Dry run:** Two runs are identical: 30 of 171 combinations covered, 3 of 57 recommendations without claim-level evidence, 0 overdue. The reader check has not been done.
- **Change:** Names the figures that must appear.

### EVD-01 Preserve provenance and unresolved observations

- **Criterion (EN):** Every catalog row and every extracted claim points to its source. Something only reported by a source stays labelled that way. Missing data or a failed fetch never becomes a negative fact.
- **Criterio (IT):** Ogni riga del catalogo e ogni affermazione estratta rimanda alla sua fonte. Ciò che è solo dichiarato da una fonte resta etichettato così. Un dato mancante o un recupero fallito non diventa mai un fatto negativo.
- **Checks:**
  - `node scripts/validate.mjs` exits 0
  - `node --test test/validate.test.mjs test/knowledge-extract.test.mjs`: 0 failed, 0 skipped
- **Dry run:** 0 of 321 rows without a source. The tests pass.
- **Change:** Adds the rule on missing data, which the tests already cover.

### EVD-02 Maintain a durable knowledge archive

- **Criterion (EN):** After a collection run, replaying the archive gives the same result digest. A failed fetch is kept as a failure and does not replace the last good copy. A backup restores and passes its integrity check.
- **Criterio (IT):** Dopo una raccolta, la rilettura dell'archivio dà la stessa impronta del risultato. Un recupero fallito resta registrato come tale e non sostituisce l'ultima copia valida. Un backup si ripristina e supera il controllo di integrità.
- **Checks:**
  - On Linux, `node --test test/knowledge-archive.test.mjs test/knowledge-collect.test.mjs test/knowledge-delta.test.mjs test/knowledge-maintenance.test.mjs test/knowledge-container.test.mjs`: 0 failed, 0 skipped
  - Record of one collection, one replay and one restore, with the digests
- **Dry run:** 24 tests pass and 5 are skipped because they need Linux. No recorded replay with both digests was found.
- **Change:** Requires the Linux tests and a recorded run. A live schedule stays outside this function.

### EVD-03 Govern knowledge sources by rights and freshness

- **Criterion (EN):** Every source states its authority, location, access and publication rules, and stage. It has a check interval and a maximum age, or both are explicitly empty because it is not polled. A restricted source is never used as an approved one.
- **Criterio (IT):** Ogni fonte dichiara autorità, posizione, regole di accesso e pubblicazione e stato. Ha un intervallo di controllo e un'età massima, oppure entrambi sono esplicitamente vuoti perché non viene interrogata. Una fonte con restrizioni non viene mai usata come approvata.
- **Checks:**
  - `node --test test/knowledge-sources.test.mjs`: 0 failed, 0 skipped
- **Dry run:** 15 sources, all complete. One, `native-agent-catalog`, has no interval by design.
- **Change:** Uses the real field names. The current wording asks for owner, endpoint and use rights, which are not fields in the file.

### API-01 Consume static versioned catalog artifacts

- **Criterion (EN):** A published release contains `api.json` with its version and source commit. Its checksum matches `SHA256SUMS`, and rebuilding from that commit gives the same bytes.
- **Criterio (IT):** Una release pubblicata contiene `api.json` con versione e commit di origine. Il suo checksum corrisponde a `SHA256SUMS` e la ricostruzione da quel commit dà gli stessi byte.
- **Checks:**
  - `shasum -a 256` of the downloaded files equals `SHA256SUMS`
  - `node scripts/build-api.mjs --release <version> <commit>`, run at that tag, equals the published file
  - `node --test test/api.test.mjs`: 0 failed, 0 skipped
- **Dry run:** For v0.3.0 the checksums of `api.json` and `manifest.json` match, and `api.json` rebuilds byte for byte.
- **Change:** Replaces "matches the schema" with a rebuild that anyone can repeat.

### API-02 Keep identity metadata separate from account access

- **Criterion (EN):** No published file contains account, access-right, credential or subscription data. The one allowed field is a flag stating that access was not checked. An automated test on the finished files fails if any other is added.
- **Criterio (IT):** Nessun file pubblicato contiene campi di account, diritti di accesso, credenziali o abbonamento. L'unico campo ammesso è l'indicazione che l'accesso non è stato controllato. Un test automatico sui file finiti fallisce se ne viene aggiunto un altro.
- **Checks:**
  - `node --test test/validate.test.mjs test/api.test.mjs test/release-metadata.test.mjs`: 0 failed, 0 skipped
  - `node --test test/published-fields.test.mjs`: scans the finished `api.json`, its committed inputs, the published v0.3.0 `manifest.json` and the knowledge export. No script here builds a manifest, so a new release needs its own manifest scanned
- **Dry run:** Tests reject such fields in the input data. A manual scan of field names found none in `api.json` or `manifest.json`, and only `entitlementChecked` in the knowledge export. At that time no test scanned the finished files; `test/published-fields.test.mjs` was added afterwards.
- **Change:** Makes explicit that the finished files are tested, not only the inputs, and allows the `entitlementChecked` flag. The new test covers this.

### API-03 Consume a versioned public knowledge contract

- **Criterion (EN):** The knowledge export states its contract version and digest. The same input and date give the same bytes, an altered export is rejected, and it contains no archive content, account data, credentials or evaluation receipts.
- **Criterio (IT):** L'export della conoscenza dichiara versione del contratto e impronta. Gli stessi dati e la stessa data danno gli stessi byte, un export alterato viene rifiutato, e non contiene contenuti dell'archivio, dati di account, credenziali o ricevute di valutazione.
- **Checks:**
  - `node scripts/knowledge-contract.mjs build api.json <date>` run twice gives identical output, and `verify` accepts it
  - `node --test test/knowledge-contract.test.mjs`: 0 failed, 0 skipped
- **Dry run:** Two builds are identical and verify. A scan of field names found only the `entitlementChecked` flag described under API-02.
- **Change:** Moves "attached to a published release" to the released step. The code is not in v0.3.0.

## Work this opens

- **ID-02:** review and publish a first exact binding. This needs a vendor source that states the mapping.
- **API-02:** the test on the finished files is added with this approval.
- **EVD-02:** record one collection, replay and restore.
- **COV-02, COV-03, COV-04, INT-03:** one reader session can cover all four pages.
- **All functions:** obtain a CI run on the commit chosen for acceptance.
