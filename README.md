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

The homepage features the black ink dragon with restrained crimson accents, served as responsive WebP files from `assets/studio/ink-dragon*.webp`. The original hall and night-tide assets are retained. There is no theme toggle: black and white (`.paper`) panes alternate by design. Colours are near-black, white to titanium, and blood red (`--red` for marks, `--red-text` for small text). The Braess figure model is in `assets/js/braess.js`. The navigation is Sekiya, Software, Creative, Essays and About; established URLs are preserved. The Software page revives the animated project gallery and features Palinoir prominently.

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

## Development handoff — 2026-12-31

The `dev/essays-and-navigation` branch is the review candidate. The last implementation commit before this documentation update is `bd7bdea76ff67de04d7f5fce20b9807537e00b73`. Continue from the remote branch rather than a temporary preview or a fresh implementation. Do not merge to main before acceptance.

### Design and source map

- `src/site.json`, `src/pages/sekiya/index.html`: revised navigation and dedicated research section.
- `src/pages/software/index.html`, `assets/js/systems-art.js`, `assets/js/palinoir-plate.js`: animated project gallery and seeded Palinoir network illustration. The illustration is not a capture of the native application.
- `src/pages/index.html`, `assets/css/journal.css`: approved homepage dragon composition. Preserve the artwork; do not generate replacements merely for a preview. Its provenance is recorded in `PROVENANCE.md`.
- `src/pages/writing/the-evidence-of-correctness/index.html`, `assets/css/editorial.css`, `assets/js/evidence-mutation.js`: draft interactive essay and reusable editorial pattern.
- Modify source files and rebuild the checked-in static output together. Do not edit only the generated HTML.

### Verification and next steps

At the implementation commit, all 25 Node tests, the build consistency check (with the existing contact configuration), and the release gate passed locally. The GitHub Site contract push workflow also succeeded. Desktop visual inspection covered the new homepage artwork; a full mobile and browser interaction regression pass remains outstanding. The essay remains a draft pending editorial and technical review.

1. Fetch the branch and independently inspect the diff against main.
2. Run the existing tests, build consistency, release gate and browser suite using the documented contact configuration. Do not replace the existing address with a placeholder or commit local configuration.
3. Review desktop and mobile layouts, navigation, legacy URLs, animations, reduced motion, accessibility, and the interactive essay. Preserve the approved visual identity and actual project statuses.
4. Use the existing authorized UAT workflow for a stable, reachable review link. A localhost URL is not a remote UAT link. No new hosting service is required for the handoff.
5. Present the review results and obtain acceptance before merging or publishing.

### Independent verification — 31 December 2026 (Claude)

- Confirmed at the handover commit: 25 static tests, build check, release gate.
- The browser suite did not visit `/sekiya/`, `/writing/the-evidence-of-correctness/`, `/work/` or `/writing/what-is-a-forecast-worth/`. All pages are now covered, a static test keeps the two page lists equal, and the reduced-motion check includes Software and Sekiya.
- With the new coverage the essay's checkboxes failed the touch check; their labels are now at least 44px high.
- After the fixes: 26 static tests and all browser scenarios pass. Warnings: inline citation markers and the bare checkboxes are small; homepage p95 frame time 33ms under software rendering.
- No page removed and no element id lost compared with `main`. External reference links answered (LinkedIn refuses automated checks).
- Private preview (tailnet only): http://winreaper.taild9f98c.ts.net:8760/

Still open: review on real Safari and iPhone; editorial and technical review of the essay (it is listed and would be published by a merge); measured performance on real hardware; the Observatory and database elements named for the Sekiya section are not on that page yet.


### Changes after first review — 31 December 2026

Requested by Joshua and seen on the private preview: a running ticker under the homepage artwork; all three essays share one format (dark title, white reading pane, contents on the left); the homepage software list is replaced by the animated project pictures; the content column widens on large screens; the ruler line under the header is removed.

Open: an insignia, avatar and more identity for the Sekiya research site (art direction: Infinity).
