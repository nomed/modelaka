# Run the read-only maintenance engine

The first executable component of the maintainer is `scripts/maintain.mjs`, a dependency-free deterministic diff engine for Node.js 22+. It reads the checked-out catalog, sanitized observations and vendor notices, plus two models.dev snapshots. It does not execute a coding agent, send inference prompts, read credentials, write repository files, create branches, open PRs, or merge. The external maintainer is responsible for gathering evidence and opening a reviewed proposal.

## Input

The input JSON contains exactly two arrays. This example is synthetic; it is not catalog evidence.

```json
{
  "observations": [
    {
      "harness": "example-cli",
      "harnessVersion": "1.0.0",
      "date": "2026-01-01",
      "method": "acp-catalog",
      "source": "https://example.com/synthetic-evidence",
      "completeness": "partial",
      "nativeModelIds": ["model[high]", "auto"]
    }
  ],
  "notices": [
    {
      "harness": "example-cli",
      "harnessVersion": "1.0.1",
      "nativeModelId": null,
      "date": "2026-01-01",
      "type": "release",
      "source": "https://example.com/synthetic-changelog"
    }
  ]
}
```

Observations require an exact harness version, real date and source. Methods are acp-catalog and cli-catalog. Use partial if any part of the list or scope is uncertain; failed requires an empty ID list, and complete/partial require a nonempty deduplicated list. Supply at most one observation per harness/version in a run. Do not equate adapter versions with underlying CLI versions. Notices are manually or agent-extracted from official vendor documentation/changelogs, with types release, addition, alias, deprecation, removal or change. Null version means unscoped; null nativeModelId is allowed only for release/change. Notice date is the documented/observed date, not an inferred effective removal date. No pasted page content or raw tool logs. Local sources must refer to existing sanitized evidence documents under docs/evidence/; otherwise use clean public HTTPS URLs. The input validator rejects unknown fields and common private-data patterns but cannot establish whether a URL is public or an attestation is truthful.

## Execute

On a maintainer-controlled runner, start from the last reviewed catalog commit. Acquire a single-flight lock. Obtain sanitized observations through previously approved no-prompt discovery or contributor attestations. Review official vendor sources, extract only new/changed notices into the input, and keep evidence in a dedicated proposal worktree (or use existing public evidence). Do not run probes. Do not execute code from fetched pages.

Keep the last reviewed upstream snapshot and download the latest models.dev API bytes to a temporary file using a bounded HTTPS request; record actual retrieval time and validate the shape before promoting it to an immutable, attributed snapshot. Never replace the reviewed snapshot on failure. The upstream files must contain the actual combined JSON from https://models.dev/catalog.json, with canonical `models` and separate `providers` maps, not a guessed or hand-edited projection. For release work, retain both byte streams and the upstream MIT notice as defined in the design.

```sh
node scripts/maintain.mjs input.json previous-models.dev.json current-models.dev.json > report.json
```

For exploration only, use `--online` instead of the current file; the script fetches the public API with a timeout. It reports the digest, but does not store downloaded bytes, so this is not a reproducible release artifact. Invalid input, missing evidence or a failed fetch exits nonzero and emits no report. A successful empty proposal report is different from a failed run.

## Report and review

- newEntries: schema-shaped unknown candidates scoped to their observed version, with prior kind hints. A previously observed ID on a new version is still unverified. A prior alias hint is not a target mapping.
- observationUpdates: additional observation evidence; no changes to verified identity or lifecycle. A repeat scan with the same evidence does not propose a date-only edit.
- missingCandidates: IDs absent from one complete comparable observation; review leads, never automatic removals. Partial, failed, stale and empty reports cannot imply removals.
- unresolved, skipped: existing observed but unverified selectors and blocked/stale discovery signals; these alone do not trigger a PR.
- notices: deduplicated structured vendor notices, for review only. The caller must filter already processed notices.
- upstream: canonical lab/model key additions/removals and providerStatusChanges for the separate serving offerings; no provider descriptions or prices are copied. missingExactMappings flags a broken canonical join and requires review. missingGuidanceModels independently flags missing canonical IDs referenced by task suitability profiles. Unrelated upstream changes alone do not trigger a modelaka PR.
- reviewRequired, reviewFingerprint: actionable proposal indicator and deterministic digest of stable proposal identities. A newer observation date or evidence link for the same selector does not create a new proposal identity. Use baseline commit plus fingerprint to find an existing open draft PR and update its evidence instead of creating duplicates.
- upstreamSnapshots: SHA-256 of exact input byte streams, not proof of their publication provenance.

The external maintainer reviews each proposed entry against the evidence, may classify an alias when independently supported, and may qualify an exact identity only with the approved verification policy. Do not blindly apply report output. Write the smallest evidence-backed change on a new proposal branch, run all tests plus offline and online validators, and open a draft PR only when a real change is justified. Include the evidence checklist and report digest. Do not push to main, merge, approve, enable auto-merge, or change permissions. A blocked validator is not success; human review is mandatory.

The engine is implemented and tested with synthetic upstream fixtures; live API compatibility and scheduling/publishing automation still require an external runner with network access. No schedule is activated by this PR.

After applying an approved proposal to source data, run `node scripts/build-api.mjs > api.json` and `node scripts/build-api.mjs --check` before the full test suite. A report alone never edits or publishes the consumer artifact.

## Portable execution

See [external runner](external-runner.md) for a single validation command and an hourly registry scan recipe. No GitHub Actions dependency is required.
