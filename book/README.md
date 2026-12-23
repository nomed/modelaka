# Modelaka Product Book

The explanatory manual for the Modelaka catalog, rendered as part of the [website](../website/README.md) build. The text names no release: the version label and source links come from the catalog given to the build.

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

Keep all original files and deep links. Source documents contain examples pinned to older releases and design-stage language: preserve explicit historical pins, distinguish current released evidence, and never turn a proposed capability into an available one. The Book is an explanatory projection, not a second schema, guidance registry or maturity register.

## Build

```sh
node website/build.mjs /tmp/modelaka-book-review
python3 -m http.server 8080 --directory /tmp/modelaka-book-review
```

The Book is at `/book/` and `/it/book/`. `scripts/build-site.mjs` adds the same pages to the published bundle. `en.md` and `it.md` are the only manuscript source; `render.mjs` supports paragraphs, inline code, bold, links, numbered steps, tables, code blocks and chapter anchors, and fails on anything else. `../website/` and `../explorer/` become links to those pages; other repository links point at the release's source commit, or at `main` in a preview.

Keep both languages in step and run `node --test test/book.test.mjs`. Before publication, check the served bundle: both languages, same-chapter language switch, light and dark, keyboard, no JavaScript, and mobile widths for tables and code.
