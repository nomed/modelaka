# Modelaka institutional website — M03 candidate

The website is distinct from the existing Explorer, canonical technical docs and future Atlas. It is an editorial candidate, not a published site. No backend, network fetch, package install or inference calls are required to render the website. External source links are deliberate.

## Preview

From the repository root, with Node.js 22+:

```sh
node website/build.mjs /tmp/modelaka-website-review
python3 -m http.server 8080 --directory /tmp/modelaka-website-review
```

Open http://localhost:8080/ (neutral directory entry uses the saved/browser preference; the redirect runs in a small blocking script inlined in every page `<head>`, which also holds the language-switch and menu handlers, so there is no separate script asset, before English content paints, and keeps the query string and fragment). Explicit English index.html and Italian /it/index.html always win; back/forward does not trigger a locale redirect. Use the language links to change language without losing the route: only that choice (click or middle-click) is saved, visiting an explicit locale URL never overwrites it. On small screens the navigation is collapsed from first paint when JavaScript is available (no-JS readers see it expanded); Escape closes it and returns focus to the menu button. Choose a fresh output directory for each build. Every page declares `hreflang` alternates (en, it, x-default) and a favicon. Without a published origin the alternates are relative and no canonical is emitted; for a publishable build pass the origin, e.g. `node website/build.mjs <out> --base-url https://host/path/`, to get absolute alternates and a canonical link; a build without it prints a note that it is a preview build. The generated static HTML can also be opened locally, without a server; language preference is best-effort where storage is restricted. Routes use stable English identifiers under both locales. All content is sourced and static; release evidence is pinned to v0.2.0 and source docs to the M03 base commit. The website testing example is a generated historical projection, not a second catalog: website/example.generated.json records the v0.2.0 source commit, Git blob, exact query and discovery result. The generator verifies the pinned api.json Git blob before running scripts/discover.mjs. A normal catalog update does not invalidate this historical example. To regenerate, obtain the api.json from the pinned release source commit and run `node website/example.mjs /path/to/pinned/api.json website/example.generated.json`; changing the pin requires explicit review and translation updates. The website tests and `node website/example.mjs --check` re-run the live `scripts/discover.mjs` on the pinned blob (read from Git, or from a path passed after `--check`) and fail if the stored projection no longer reproduces; the test is skipped only in a checkout without that blob. `api.json` is checked out byte-for-byte (`.gitattributes`), so the blob check does not depend on line-ending settings. This is a source projection, not a release-artifact integrity check. Both matching candidates and their evidence are shown, without ranking. No invented deployment links for Atlas or Explorer. Existing Explorer has its own release-only build process.

## Acceptance

```sh
node --test test/website.test.mjs
node --test test/*.test.mjs
node scripts/validate.mjs
node scripts/build-api.mjs --check
node website/example.mjs --check   # reads the pinned v0.2.0 blob from Git
```

Browser review: neutral entry, explicit locale URLs/new tabs/history, collapsed mobile menu keyboard/resize, sample evidence links, seven pages × EN/IT, desktop and mobile, light and dark, keyboard, locale persistence and same-route switch, source links, deep links, no overflow. Verify the actual served content separately. This candidate does not change hosting, release assets, Atlas, Explorer, permissions, workflow or deployment. Sponsor acceptance is required before publication. Source: issue #10 M02.

## Product Book

The same build now emits the institutional Website plus the Product Book: English `/book/index.html`, Italian `/it/book/index.html`, seven chapters each at stable IDs. The Book is rendered directly from `book/en.md` and `book/it.md`, with shared assets and reciprocal links. See `book/README.md` for the preservation map and qualification gate. No production origin is implied by a preview build.
