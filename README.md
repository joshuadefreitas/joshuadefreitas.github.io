# joshuadefreitas.github.io

A small static site: plain HTML, one stylesheet, a few small scripts, self-hosted fonts. No framework, no runtime dependencies.

```
src/pages/       page bodies, each starting with a <!--meta {...}--> header (path, title, description)
src/partials/    head, masthead, footer, two inline figures and the playable model
src/works.json   the design studies: one entry each; the build makes their pages and grids
scripts/build.mjs  builds src/ into the pages at the repo root (npm run build); --check verifies they are current
assets/          css, js, fonts (Newsreader, Inter, DM Mono: SIL OFL, see assets/fonts), artwork, images
scripts/browser/   real-browser checks over the DevTools protocol (npm run qa, needs Chromium)
tests/           static checks (npm test)
```

Preview: `npm run serve`, then open http://127.0.0.1:8750/ (absolute URLs mean it needs to be served from the root, not opened as a file).

The contact address is configured locally, not in source: put `{"email": "…"}` in `src/site.local.json` (git-ignored) or set `SITE_EMAIL`, then `npm run build`. Without it the Email link is a visible placeholder, and `npm run release:check` (also run on every pull request to `main`) fails until it is set. The address appears only in the built pages' `mailto:` links.

`scripts/arcs.py` redraws the Engineering Workbench arc figure from a model produced by that tool (`src/partials/arcs.html` is its checked-in output).

The homepage shows the still hall plate from `assets/studio/`. There is no theme toggle: black and white (`.paper`) panes alternate by design. Colours are near-black, white to titanium, and blood red (`--red` for marks, `--red-text` for small text). The Braess figure model is in `assets/js/braess.js`. The Work index links to the existing software, design, lab and archive pages. Knowledge lives at `/writing/` and includes the draft forecast lesson.

To add a study: put `NAME.webp` and a 900-pixel-wide `NAME-s.webp` (neutral, with blood red where the original is lime) in `assets/art-red/`, add one entry to
`src/works.json` and run `npm run build`. Sources and rights are recorded in `PROVENANCE.md`.

## Status and check

**Status:** active.

```sh
npm test
```

Before publishing, also run `npm run build:check`, `npm run release:check` and `npm run qa` (browser).

### Editorial essays

Use a new source page under `src/pages/writing/<slug>/index.html`. The usual metadata supports `styles: ["/assets/css/editorial.css"]`, optional page scripts, `nav: "writing"`, and article JSON-LD. Inside the page, use `.editorial-essay`, a `.hero` with the title and deck, and a `.layout` with a labelled contents navigation and an article. The stylesheet is scoped to the editorial wrapper. Keep article-specific interactions in a separate JS file and add tests for their state transitions. The evidence-of-correctness essay is the first example.

The public labels Creative and Essays deliberately retain the established `/design/` and `/writing/` URLs. The old `/software/#sekiya` anchor forwards readers to the dedicated Sekiya page by a normal link; `/work/` remains available for existing links.
