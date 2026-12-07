# modelaka

**Model, also known as.** An open catalog that maps the model IDs used by coding agents (Copilot CLI, Claude Code, Codex CLI, ...) to the canonical model behind them, with evidence of how and when each mapping was verified.

The same model has different names in different agents: Copilot CLI calls it `claude-sonnet-5.5`, the canonical ID is `anthropic/claude-sonnet-5-5`, Claude Code exposes dated IDs plus moving aliases such as `sonnet` or `default`. Agents add, rename and deprecate models all the time. Tools that route work across agents need to know, for a given agent version, which native ID really is which model.

## Scope

modelaka builds on [models.dev](https://github.com/sst/models.dev), which already catalogs providers, canonical model IDs, prices, limits and deprecations. modelaka adds only what models.dev does not cover:

- **agents/harnesses** (the CLI or adapter you actually run), not API providers;
- **aliases** that move over time, kept separate from exact models;
- **agent versions** each mapping was verified on;
- **verification evidence**: date and method, never private data.

Fixes that belong to models.dev are sent upstream.

## Data

One file per agent in [`data/`](data), named after the agent (`copilot-cli.json`, `claude-code.json`, ...). Each entry:

| Field | Meaning |
| --- | --- |
| `nativeModelId` | Exact ID as advertised by the agent (case-sensitive, opaque). |
| `kind` | `exact` (one specific model) or `alias` (moving pointer, e.g. `opus`). |
| `canonicalModelId` | models.dev ID `provider/model` for `exact`; always `null` for `alias`. |
| `status` | `active`, `deprecated` or `removed`. |
| `harnessVersions` | Exact agent versions the entry was observed/verified on. |
| `verified` | `{date, method}` or `null`. Required for `exact`. |
| `summary`, `useWhen` | Short original description and when to use the model (max 280 chars). |
| `sources` | HTTPS links supporting the entry. |

## Rules

1. An alias is never an exact mapping.
2. A mapping is valid only for the listed agent versions. A new agent version needs re-verification before it is added.
3. A model appearing in an agent's catalog does not prove the user is entitled to use it.
4. No private data: no accounts, emails, raw logs or request IDs. Unknown fields are rejected.
5. Descriptions are written by contributors with links to sources; provider text is not copied.

### Verification methods

- `acp-probe-native-record`: one minimal prompt sent to the agent over ACP in an isolated profile (no tools, files or terminal, minimal environment); the agent's own session record confirms which model answered.
- `provider-documentation`: the agent vendor documents the exact ID-to-model correspondence.

## Validate

Requires Node.js 22+. No dependencies.

```sh
node --test test/*.test.mjs
node scripts/validate.mjs --online   # also checks canonical IDs exist on models.dev
```

## Status

Early. Seeded from [nomed/two#48](https://github.com/nomed/two/issues/48); design in [nomed/two#54](https://github.com/nomed/two/issues/54). A scheduled maintainer agent that proposes new entries as pull requests is planned; every change is reviewed by a human.

## License

[MIT](LICENSE).
