# Release monitoring

Run hourly on an external Node.js 22+ runner:

```sh
node scripts/check-releases.mjs > release-report.json
```

This read-only first implementation queries npm stable dist-tags and separately records advertised prerelease channels. It does not install packages, authenticate, invoke inference, edit the catalog, or merge. On failure it returns an explicit unknown record and exits nonzero; retain the last successful report separately, marked stale. Never publish a failed report as fresh evidence.

The registry lists package versions, not the models served by a live account. Every new version requires inventory review. Version-specific coverage counts documented, observed and verified entries independently; completeness remains unknown until independently established. A version upgrade never inherits exact mappings. The external scheduler compares successful reports and deduplicates proposals by harness/version/channel. A human reviews any inventory changes. Publish the release report independently from the immutable modelaka artifact; consumers may join by harness slug. No hourly scheduler or PR publisher is activated by this change.

ChatGPT and other rolling web assistants require a separate release-note observation adapter, not invented CLI SemVer. Cursor and other non-npm release channels require their own official-source adapter. GitHub release-note cross-checking is a future extension of the scanner; the registry is currently the authoritative source for the tracked npm distribution only.

No paid probes without explicit authorization. All source references must be public vendor resources. A registry response is untrusted data and never executable.

The scanner follows `@opencode/cli` for opencode, the package named by the vendor README, and `@agentclientprotocol/claude-agent-acp`, the vendor's rename of `@zed-industries/claude-agent-acp`. The previous names (`opencode-ai` for opencode) no longer receive the current releases.

## Reviewed public snapshot

The scan report is transient. A human-reviewed release record in `release-metadata.json` is integrated into the deterministic API by the generator. `lastCheckedAt` is a UTC date, not a freshness promise. Missing evidence yields null; even documented current-version rows do not establish completeness. The initial Codex record cites its official stable GitHub release. The other release records are deliberately unknown until verified. A new scan must not modify the immutable published release; propose an update and publish a new version after approval.
