# Catalog explorer

A dependency-free static browser UI for the public modelaka contract, published as a page of the [website](../website/README.md) in English and Italian. A query such as `?task=testing&complexity=all&priority=balanced` opens the matching result. To preview it on its own, from the repository root:

```sh
python3 -m http.server 8000
```

Open http://localhost:8000/explorer/. Serving the repository root makes api.json and scripts/discover.mjs available. Do not open index.html via file:// because browsers restrict module and fetch loading.

The default data is the repository's unversioned preview. Download a published api.json from GitHub Releases and use Open JSON file to inspect that version locally. The UI displays the declared release identity but does not verify its file digest; consumers must verify SHA256SUMS independently. Local imports are explicitly labeled unauthenticated, and relative evidence paths in imported previews are not resolved against the host site's unrelated source tree. The selected file stays in the browser. The UI has no accounts, analytics, backend, dependencies or inference calls. Evidence links open separately.

Model discovery uses the same discover.mjs function as the CLI: recommendations are unranked, and active exact bindings remain version-specific. Agent inventory exposes literal selectors, aliases, unresolved identities, lifecycle, evidence and stable release coverage. Missing evidence is not proof of unavailability. No filter makes a binding eligible for execution.

Provider lifecycle lists every model that has a recorded claim or, in the bundled catalog, guidance. A model without claims is named and marked as such, and a model outside the snapshot's provider scope says so. When a newer review changes a claim, the earlier one stays below it with its date and source. A later review with the same value confirms the claim, so only the latest date is shown. Knowledge quality shows how many workload combinations have guidance and how many have none. Below the figures it names every listed model without guidance, with the recorded reason, source and review date from `knowledge/guidance-gaps.json`. Names are compared only to find missing reviews; a match does not identify a model or bind it to an agent.

## Filters and links

- Task, complexity and priority each accept "All" (`all` in the link). A value missing from a link means `all`; an unknown value counts as missing. Each option shows how many candidates match exactly with the other two filters unchanged.
- When nothing matches exactly, the Explorer shows the guidance recorded for the same task with any complexity and priority, labelled as not matching every filter. If the task has no guidance at all, it says so and offers all tasks. Every recommendation shows its own task, complexity and priority. The fallback belongs to the page: `discover.mjs` returns exact matches only.
- The agent inventory keeps its filters in the link too: `view=agents`, `agent`, `version`, `kind`, `q` and `page`. Versions can be chosen once an agent is selected, because version numbers of different agents are not comparable. Links describe the published data, so they are not updated while a local file is open.

## Release-only deployment

Build a self-contained static site from a published, pinned release (not the development preview):

```sh
D=$(mktemp -d)
gh release download v0.1.0 --repo nomed/modelaka \
  --pattern api.json --pattern manifest.json --dir "$D"
node scripts/build-explorer.mjs "$D/api.json" "$D/manifest.json" "$D/site"
python3 -m http.server 8000 --directory "$D/site"
```

Open http://localhost:8000/. The builder checks release identity and the SHA-256 declared in the manifest, refuses preview data and existing output directories, and copies only the public site assets, unchanged release JSON, and manifest. Obtain the manifest from the trusted pinned release and verify its own digest independently; a matching manifest alone does not authenticate the publisher. The site works without external requests for its data, including on a static host under a subpath. No GitHub Actions, Pages configuration or live deployment is performed here. Publish the contents of the new site directory, never an entire local workspace. Do not publish private data.

The inventory paginates at 24 entries and labels prerelease versions. An invalid imported file leaves the last valid catalog visible. The browser validates the structure it consumes but does not certify identity evidence, release signatures or runtime availability.

Tests: node --test test/explorer.test.mjs test/explorer-release.test.mjs. Browser acceptance: load the preview, switch both views, filter by version and kind, load a downloaded release API, check source links and try an invalid JSON file. Verify mobile width and keyboard navigation. 

## Mirrored site (website + Explorer)

The public site is one bundle published unchanged to GitHub Pages (https://nomed.github.io/modelaka/) and to the private portal. The website sits at the root and the Explorer under explorer/:

```sh
D=$(mktemp -d)
gh release download v0.3.0 --repo nomed/modelaka \
  --pattern api.json --pattern manifest.json --pattern SHA256SUMS --dir "$D"
(cd "$D" && grep -E ' (api|manifest)\.json$' SHA256SUMS | shasum -a 256 -c -)
node scripts/build-site.mjs "$D/api.json" "$D/manifest.json" "$D/site" --base-url https://nomed.github.io/modelaka/
```

scripts/build-site.mjs runs the same release checks as build-explorer.mjs, then adds the website (built with --base-url and the release catalog) at the root. The Explorer is a page of the website, at explorer/ and it/explorer/, with the same navigation and styles; only index.html and explorer/index.html may replace files of the standalone Explorer build. All local links are relative, so the same bytes work on both hosts; the canonical and hreflang links point to GitHub Pages. Version labels come from the release data, so a new release only needs a rebuild from its assets. Publish the whole new directory to both mirrors, never a partial copy.
