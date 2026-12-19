# Selection audit

Run `node scripts/selection-audit.mjs` after catalog validation. The report partitions discovery queries into missing guidance, guidance without a binding, and at least one active verified binding. None implies account access. Only use discover() verifiedBindings for subsequent installation checks. Never route from the review list.

## Evidence review, 2026-12-19

At c936d80 the 171 queries yielded 146 without guidance and 25 with guidance only. Zero had verified bindings.

| Harness | Selector | Overlapping queries | Evidence |
| --- | --- | ---: | --- |
| Codex CLI 0.174.0 | gpt-6.2-sol | 5 | fallback catalog |
| Codex CLI 0.174.0 | gpt-6-luna | 4 | fallback catalog |
| Codex CLI 0.174.0 | gpt-6.1-terra | 3 | fallback catalog |
| Codex CLI 0.174.0 | gpt-6.2-astra | 3 | fallback catalog |
| Copilot CLI 1.0.121-2 | gpt-6.2-sol | 5 | provisional |
| Copilot CLI 1.0.121-2 | claude-sonnet-5 | 3 | provisional |

Count each (task, complexity, priority) once if any candidate ID ends in a slash followed by a listed selector. Codex covers 15 distinct textual matches. Both Copilot leads together overlap five, all within those 15. Ten guided queries have no lead here. These counts measure review scope only.

The [pinned Codex fallback catalog](https://github.com/openai/codex/blob/rust-v0.174.0/codex-rs/models-manager/models.json) contains all four slugs. It does not establish the underlying model that serves a request. Seek explicit version-scoped vendor mapping first.

The [Copilot prerelease attestation](evidence/2026-12-08-copilot-cli-1-0-121-2-acp-probe.md) lacks the public reference for prior approval. Recover the original reference and review the evidence before reclassification. Never transfer prerelease findings to stable.

All six remain unknown under the [verification contract](design.md#verification). No new probe was run. Any future probe requires separate scoped approval and isolation under the [maintainer policy](maintainer-agent.md).
