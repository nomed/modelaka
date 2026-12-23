# Modelaka website

The bilingual (EN/IT) static website, including the Explorer page. It is published as one bundle to GitHub Pages (https://nomed.github.io/modelaka/) and to the private portal; [docs/explorer.md](../docs/explorer.md#mirrored-site-website--explorer) describes that build. Rendering needs no backend, network, package install or inference calls.

## Preview

From the repository root, with Node.js 22+ and a fresh output directory for each build:

```sh
node website/build.mjs /tmp/modelaka-website-review
python3 -m http.server 8080 --directory /tmp/modelaka-website-review
```

Open http://localhost:8080/. The standalone build uses the repository `api.json` and labels its data "development preview", never a release number. It refuses release data: `scripts/build-site.mjs` is the only publish build. The Explorer and the live sample need HTTP; the other pages also open from disk.

## Structure

- `content.mjs`: page text and routes for both languages. `{tokens}` are filled at build time, so version labels always come from the catalog given to the build.
- `build.mjs`: renders every page with the shared navigation, footer and styles.
- `../explorer/`: the interactive Explorer, its EN/IT strings and the sample shared by server and browser. Catalog data stays in English and is marked `lang="en"` on Italian pages.

The sample block runs `scripts/discover.mjs` on the build's catalog (testing, any complexity, any priority) and is rendered into the HTML, so it works without JavaScript. With JavaScript its three selectors, each with an "All" option, update the result; an empty selection shows the closest guidance, labelled as such, and "Open in Explorer" carries the same query (`?task=&complexity=&priority=`).

## Product Book

The same build renders the [Product Book](../book/README.md) from `book/en.md` and `book/it.md`: `/book/` in English and `/it/book/` in Italian, an index and seven chapters each, with the shared styles and links to and from the website. Its release label and source links come from the build's catalog.

## Behaviour to preserve

- The neutral entry follows the saved or browser language, before content paints, keeping query and fragment. Explicit locale URLs always win, and only the language links save a choice.
- On small screens the navigation is collapsed when JavaScript is available and expanded without it; Escape closes it and returns focus to the button.
- Every page declares `hreflang` alternates. `--base-url https://host/path/` makes them absolute and adds a canonical link; without it the build is a preview.
- All local links are relative, so the same files work at a domain root or under a subpath.

## Acceptance

```sh
node --test test/*.test.mjs
node scripts/validate.mjs
node scripts/build-api.mjs --check
```

Browser review, on the served release bundle: every page in EN and IT, desktop and mobile, light and dark, keyboard, no overflow, no console errors or failed requests; sample selectors and the link to the Explorer; Explorer tabs, inventory paging and JSON import; the sample without JavaScript.
