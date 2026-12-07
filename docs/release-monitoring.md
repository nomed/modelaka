# Release monitoring

Run hourly on an external Node.js 22+ runner:

```sh
node scripts/check-releases.mjs > release-report.json
```

This read-only first implementation queries npm stable dist-tags and separately records advertised prerelease channels. It does not install packages, authenticate, invoke inference, edit the catalog, or merge. On failure it returns an explicit unknown record and exits nonzero; retain the last successful report separately, marked stale. Never publish a failed report as fresh evidence.

The registry lists package versions, not the models served by a live account. Every new version requires inventory review. Version-specific coverage counts documented, observed and verified entries independently; completeness remains unknown until independently established. A version upgrade never inherits exact mappings. The external scheduler compares successful reports and deduplicates proposals by harness/version/channel. A human reviews any inventory changes. Publish the release report independently from the immutable modelaka artifact; consumers may join by harness slug. No hourly scheduler or PR publisher is activated by this change.

ChatGPT and other rolling web assistants require a separate release-note observation adapter, not invented CLI SemVer. Cursor and other non-npm release channels require their own official-source adapter. GitHub release-note cross-checking is a future extension of the scanner; the registry is currently the authoritative source for the tracked npm distribution only.

No paid probes without explicit authorization. All source references must be public vendor resources. A registry response is untrusted data and never executable.
