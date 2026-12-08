# Catalog explorer

A dependency-free static browser UI for the public modelaka contract. From the repository root:

```sh
python3 -m http.server 8000
```

Open http://localhost:8000/explorer/. Serving the repository root makes api.json and scripts/discover.mjs available. Do not open index.html via file:// because browsers restrict module and fetch loading.

The default data is the repository's unversioned preview. Download a published api.json from GitHub Releases and use Open JSON file to inspect that version locally. The UI displays the declared release identity but does not verify its file digest; consumers must verify SHA256SUMS independently. The selected file stays in the browser. The UI has no accounts, analytics, backend, dependencies or inference calls. Evidence links open separately.

Model discovery uses the same discover.mjs function as the CLI: recommendations are unranked, and active exact bindings remain version-specific. Agent inventory exposes literal selectors, aliases, unresolved identities, lifecycle, evidence and stable release coverage. Missing evidence is not proof of unavailability. No filter makes a binding eligible for execution.

Deployment is optional: host the repository root as static files, retaining the relative paths. No GitHub Actions or Pages deployment is configured by this change. A release-only deployment should use a verified pinned artifact as api.json. Do not publish private data.

Tests: node --test test/explorer.test.mjs. Browser acceptance: load the preview, switch both views, filter by version and kind, load a downloaded release API, check source links and try an invalid JSON file. Verify mobile width and keyboard navigation. 
