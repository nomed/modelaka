# Catalog observation — 2026-12-07 (UTC)

Contributor-supplied historical discovery attestation, transcribed on 2026-12-07 from an existing sanitized catalog fixture and discovery report. No new agent invocation was performed for this contribution. Only model selector IDs, tool versions and the scope/limits of evidence are retained here. The attestation is subject to human review; it is not raw session data or provider-side verification.

## Copilot CLI

- Harness: copilot-cli 1.0.121; discovery client: ACPX 0.23.0 (package version reported; source commit provenance not established).
- Method: ACP catalog discovery, no inference prompt. The reported catalog contained 21 records, including a duplicate auto entry; 20 distinct IDs are preserved below.
- Observed selectors (one capture; not a universal or current availability claim):

- `auto`
- `claude-sonnet-5.5`
- `claude-sonnet-5`
- `claude-opus-5.5`
- `claude-haiku-5.5`
- `claude-haiku-4.5`
- `gpt-6.2-sol`
- `gpt-6.2-astra`
- `gpt-6.1-terra`
- `gpt-5.6-sol`
- `gpt-5.3-codex`
- `mai-code-2`
- `mai-code-2-flash`
- `mai-code-1.1-flash`
- `gemini-4-neon`
- `gemini-4-hydrogen`
- `gemini-4-carbon`
- `gemini-4-argon`
- `gemini-3.8-flash`
- `grok-4.6`

The vendor documents [automatic model selection](https://docs.github.com/en/copilot/reference/copilot-cli-reference/cli-command-reference#supported-models). The other selectors are opaque; their spelling is not evidence of canonical identity. Earlier probes reported native model strings for claude-sonnet-5 and gpt-6.2-sol, but those probes did not satisfy the isolated-profile requirement. A later isolation experiment on gpt-6.2-sol lacks a published same-run identity attestation. Neither qualifies as an exact mapping under this contract. The original seed proposed anthropic/claude-sonnet-5 and openai/gpt-6.2-sol respectively. These are unqualified hypotheses, not canonical assignments, and must not be used for routing.

## Claude ACP adapter

- Harness: claude-agent-acp 0.115.0; discovery client: ACPX 0.23.0.
- Method: ACP catalog discovery, no inference prompt. A discovery report identifies 14 offers, but only these five alias strings are individually established in the available report: `default`, `opus`, `sonnet`, `haiku`, `fable`.
- The original seed named Claude Code 2.1.310, but the underlying CLI/SDK version was not independently established for that same observation; do not apply the adapter version to the CLI. This is a partial list, not a basis for removal detection. The [Claude Code model configuration](https://code.claude.com/docs/en/model-config#model-aliases) documents the moving selectors independently of this observation.

A Codex ACP catalog was also reported, but individual advertised IDs are not established by the available sanitized report; no Codex entries are inferred. None of the observations establish entitlement, quota, billing, provider identity, or global lifecycle status.
