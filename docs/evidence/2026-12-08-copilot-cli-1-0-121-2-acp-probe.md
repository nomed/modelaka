# Copilot CLI 1.0.121-2: ACP probe attestation

Provisional sanitized attestation reporting two ACP probes. It contains no account, session, request or path data.

**Review status: unresolved.** The contributor reports advance maintainer approval, but the public approval reference required by the [maintainer policy](../maintainer-agent.md) is missing. Both selectors remain `unknown` with null canonical identity and verification in the catalog. The results and upstream corroboration below are preserved as reported evidence, not an accepted exact mapping. A maintainer must supply and review the contemporaneous authorization reference and isolation evidence before promotion; later approval must not be presented as prior authorization.

## Scope

| Field | Value |
| --- | --- |
| Harness | `copilot-cli` (native ACP, `copilot --acp --stdio`, no separate adapter) |
| Harness version | `1.0.121-2`, as reported by ACP `agentInfo.version` and `copilot --version` ([release](https://github.com/github/copilot-cli/releases/tag/v1.0.121-2)) |
| ACP client | ACPX 0.23.0 (`acpx` on npm), `exec` one-shot mode |
| Approval | Repository maintainer, before each probe; budget one premium request per selector |
| Probes run | 2 (one per selector), no retries |

## Isolation

- Fresh dedicated Copilot profile (`COPILOT_HOME` pointing to an empty directory). Its config held only the login pointer; credentials stayed in the OS keychain and were not copied or exported.
- `copilot instruction list` in that profile: no instruction sources.
- Agent flags: `--no-custom-instructions --disable-builtin-mcps --no-auto-update`.
- ACPX flags: `--deny-all --no-fs --no-terminal --allowed-tools "" --max-turns 1`.
- Process started with an empty environment plus only `HOME`, `USER`, `TMPDIR`, `PATH` and `COPILOT_HOME`; no tokens.
- Empty scratch working directory. No fallback model is configured.
- The session record was written only to the dedicated profile, not to the operator profile.

## Results

| Date (UTC) | Requested selector | Prompt | Answer | Native record `assistant.message.model` | Premium requests |
| --- | --- | --- | --- | --- | --- |
| 2026-12-07 | `gpt-6.2-sol` | `Reply with exactly: ok` | `ok` | `gpt-6.2-sol` | 1 |
| 2026-12-08 | `claude-sonnet-5` | `Reply with exactly: ok` | `ok` | `claude-sonnet-5` | 1 |

The native record names the model in Copilot's own namespace. The canonical identity comes from models.dev's Copilot offering files at a pinned revision, which declare `base_model`:

- [`github-copilot/claude-sonnet-5`](https://github.com/anomalyco/models.dev/blob/7af51228d8a2f41b3274deeb44f23476e6bcb14d/providers/github-copilot/models/claude-sonnet-5.toml) -> `anthropic/claude-sonnet-5`
- [`github-copilot/gpt-6.2-sol`](https://github.com/anomalyco/models.dev/blob/7af51228d8a2f41b3274deeb44f23476e6bcb14d/providers/github-copilot/models/gpt-6.2-sol.toml) -> `openai/gpt-6.2-sol`

## Limits

- The native record is the agent's own claim; there is no provider-side confirmation.
- Valid only for Copilot CLI `1.0.121-2`, an official prerelease, not the current stable release `1.0.122` ([stable release](https://github.com/github/copilot-cli/releases/tag/v1.0.122)). Stable coverage is not established by these probes. Other versions need a new approved probe or version-specific vendor documentation.
- A successful answer does not establish that any other account is entitled to the model.
