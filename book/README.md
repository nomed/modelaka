# Modelaka Product Book

M04.2 navigable candidate — source baseline [7231658](https://github.com/nomed/modelaka/tree/723165882ca75bdf6594d6a0179bfc057b13df2b); released data [v0.2.0](https://github.com/nomed/modelaka/releases/tag/v0.2.0). Not a published Book.

Read [English](en.md) or [Italiano](it.md). Both editions have the same seven stable chapter IDs. The institutional website introduces value; the Book explains concepts and integration; Atlas will report readiness from its own evidence register; Explorer is the real catalog interface.

## Preservation and ownership

| Chapter | Existing canonical material retained |
| --- | --- |
| 01 Architecture | [Design](../docs/design.md), [README](../README.md) |
| 02 Identity | [Data](../data/), [Design / verification](../docs/design.md#verification), [Evidence](../docs/evidence/) |
| 03 Model intelligence | [Model intelligence](../docs/model-intelligence.md), [Guidance](../guidance.json), [Discovery code](../scripts/discover.mjs), [Selection audit](../docs/selection-audit.md) |
| 04 Consumer integration | [Consumer API](../docs/consumer-api.md), [Explorer](../docs/explorer.md), [Examples](../examples/) |
| 05 Trust and lifecycle | [Release monitoring](../docs/release-monitoring.md), [Release metadata](../release-metadata.json), [Releases](https://github.com/nomed/modelaka/releases) |
| 06 Maintain and contribute | [Contributing](../CONTRIBUTING.md), [Maintainer specification](../docs/maintainer-agent.md), [Runbook](../docs/maintainer-runbook.md), [External runner](../docs/external-runner.md) |
| 07 Boundaries and future work | [Design](../docs/design.md), [Model intelligence](../docs/model-intelligence.md), [Selection audit](../docs/selection-audit.md) |

Keep all original files and deep links. Source documents contain historical v0.1.0 examples and design-stage language: preserve explicit historical pins, distinguish current released evidence, and never turn a proposed capability into an available one. The Book is an explanatory projection, not a second schema, guidance registry or maturity register.

## Build and next gate (M04.3)

Build the unified static Website and Book with `node website/build.mjs /tmp/modelaka-book-review` and serve with `python3 -m http.server 8080 --directory /tmp/modelaka-book-review`. The Book is at `/book/index.html` and `/it/book/index.html`. Markdown is the single manuscript source; the restricted renderer preserves paragraphs, inline code, bold, links, numbered steps, tables, code blocks and chapter anchors. Source references resolve to the reviewed main commit rather than to imaginary deployment URLs. The original source documents are unchanged. Qualify chapter parity, links, code examples, responsive light/dark, keyboard navigation, actual served routes and exact revision. Sponsor review precedes publication. No new hosting, workflows, credentials or releases in M04.1.
