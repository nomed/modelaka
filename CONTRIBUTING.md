# Contributing to modelaka

Thanks for helping make agent model identity trustworthy. The catalog is MIT-licensed, dependency-free and intentionally conservative. Read [the design](docs/design.md) and [maintenance policy](docs/maintainer-agent.md) first.

## Add or verify an entry

1. Create a branch from main; never push directly to main. Check `data/<harness>.json` for the exact, case-sensitive native ID and version. Use a stable harness slug, not an API provider name. Keep decorated IDs literal.
2. For each version, record one entry. Use kind exact only if evidence establishes the underlying models.dev provider/model ID for that specific version; set verified to the actual date and method. Known moving selectors use kind alias, canonicalModelId null and verified null. If evidence is insufficient, use kind unknown with both fields null. An unversioned non-exact candidate has an empty harnessVersions array and status unknown. Never infer a version, identity or entitlement.
3. Write your own summary and useWhen (max 280 characters each), with public HTTPS source links; avoid unsupported recommendations. For exact rows include links that substantiate the specific version, selector, actual model and verification method. For unverified rows, explain what is missing. Do not copy provider descriptions or manually add provider metadata.
4. Record active/deprecated/removed only when supported for the listed agent version; otherwise use unknown. A failed request or disappearing catalog offer is not by itself proof of removal. Preserve historical verified rows and older releases.

## Acceptable evidence

- Official agent-vendor documentation explicitly linking exact native selector and canonical model for the exact agent version.
- A maintainer-approved ACP probe with a pinned CLI/adapter in an isolated agent profile, minimal token-free environment, deny-all, no tools/files/terminal or fallback. A same-run native session record must confirm the actual responding model; publish a sanitized attestation and public supporting links only. Explicit maintainer approval and quota budget are required **before any probe**. Do not run probes for this PR by default.
- Versioned catalog listings and official changelogs are acceptable for observation, alias classification and lifecycle, but not exact identity unless they establish it. Public current documentation can support an unscoped alias/candidate.

Rejected: string/name matching, stripping decorations, model self-report, successful response alone, request ID patterns, generic provider documentation, unapproved/non-isolated probes, guessed alias targets, ranges or undocumented version claims, and assumed entitlement. Private evidence is not reviewable public evidence; do not publish or link it. No accounts, emails, tokens, raw logs, request/session IDs, private source URLs, personal paths or auth records anywhere in the repo or PR. Use clean HTTPS URLs without credentials or query strings. Unknown fields are rejected, but automated checks are not a complete privacy audit.

## Validate and submit

Use Node.js 22+ and no runtime dependencies.

```sh
node --test test/*.test.mjs
node scripts/validate.mjs
node scripts/validate.mjs --online
```

The online check uses live models.dev and must not be reported as passed if network access fails. If an ID is absent, investigate and propose a fix upstream; do not invent or locally override a canonical ID. Submit a draft PR if validation is blocked, and have a maintainer rerun it before approval. Include the evidence checklist from the maintainer spec, test results, Node version, sources, date, exact version, any unresolved candidates and confirmation of privacy/no copied prose. Explicitly say whether a probe was run and, if so, its approval and isolation evidence. All changes require human review; no direct pushes, automated merges or self-approval. A listing or mapping does not establish that any user can use the model.
