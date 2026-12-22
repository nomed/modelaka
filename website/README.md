# Modelaka institutional website — M03 candidate

The website is distinct from the existing Explorer, canonical technical docs and future Atlas. It is an editorial candidate, not a published site. No backend, network fetch, package install or inference calls are required to render the website. External source links are deliberate.

## Preview

From the repository root, with Node.js 22+:

```sh
node website/build.mjs /tmp/modelaka-website-review
python3 -m http.server 8080 --directory /tmp/modelaka-website-review
```

Open http://localhost:8080/ (neutral directory entry uses the saved/browser preference). Explicit English index.html and Italian /it/index.html always win; back/forward does not trigger a locale redirect. Use the language links to change language without losing the route. Choose a fresh output directory for each build. The generated static HTML can also be opened locally, without a server; language preference is best-effort where storage is restricted. Routes use stable English identifiers under both locales. All content is sourced and static; release evidence is pinned to v0.2.0 and source docs to the M03 base commit. The website testing example is a generated historical projection, not a second catalog: website/example.generated.json records the v0.2.0 source commit, Git blob, exact query and discovery result. The generator verifies the pinned api.json Git blob before running scripts/discover.mjs. A normal catalog update does not invalidate this historical example. To regenerate, obtain the api.json from the pinned release source commit and run `node website/example.mjs /path/to/pinned/api.json website/example.generated.json`; changing the pin requires explicit review and translation updates. This is a source projection, not a release-artifact integrity check. Both matching candidates and their evidence are shown, without ranking. No invented deployment links for Atlas or Explorer. Existing Explorer has its own release-only build process.

## Acceptance

```sh
node --test test/website.test.mjs
node --test test/*.test.mjs
node scripts/validate.mjs
node scripts/build-api.mjs --check
```

Browser review: neutral entry, explicit locale URLs/new tabs/history, collapsed mobile menu keyboard/resize, sample evidence links, seven pages × EN/IT, desktop and mobile, light and dark, keyboard, locale persistence and same-route switch, source links, deep links, no overflow. Verify the actual served content separately. This candidate does not change hosting, release assets, Atlas, Explorer, permissions, workflow or deployment. Sponsor acceptance is required before publication. Source: issue #10 M02.
