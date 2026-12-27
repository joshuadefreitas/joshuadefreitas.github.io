# Artwork, type and data: where everything comes from

Recorded 29 and 30 November 2026. The site uses **no stock photograph, downloaded model, downloaded texture
or generative-image model**. No photograph or likeness of a real person appears.

## Artwork (`assets/art`)

| Files | Made from | Tool |
|---|---|---|
| `dependencies-wide`, `-tall`, `-detail` | The dependency model of pytest in `src/partials/arcs.html` | `scripts/art/dependencies.py`, Blender 4.1.1 (a GPL application; its licence does not cover its output), Cycles, OpenImageDenoise |
| `order-of-addition` | Pseudo-random numbers summed in 32-bit and 64-bit floating point | `assets/js/order.js`, drawn by `scripts/art/posters.mjs` |
| `vibrating-plate` | Standing modes of an idealised square plate | `assets/js/chladni.js`, drawn by `scripts/art/posters.mjs` |
| `defector` | The model of M. A. Nowak and R. M. May, *Nature* 359 (1992) | Computed and rendered with a small path tracer written for this site's artwork |
| `vintages` | A synthetic series made for testing | The same path tracer |
| `hub`, `twill`, `fold` | Original geometry and shaders | The same path tracer |

The path tracer's sources are kept with the working files, outside this repository.

"Original" means made for Joshua de Freitas with AI assistance (code written with Claude). Whether and how
copyright attaches to AI-assisted work depends on jurisdiction.

## Plates (`assets/studio`)

The hall, the impeller, the turned flange and the obsidian block are original scenes modelled by script and
rendered in Blender 4.1.1 (Cycles, OpenImageDenoise). The background of every page (`assets/js/field.js`) is an
original shader. None uses a photograph, downloaded model or texture, or generative-image model. The quotation in the
footer is from Adam Ferguson, *An Essay on the History of Civil Society* (1767), which is in the public domain.

## Data

pytest is open-source software by its contributors (MIT licence). The figures use only its file-to-file
connections as read by static analysis; no pytest source code is reproduced.

The link-preview picture (`assets/img/social-card.png`) is a screenshot of the front page held at one moment, drawn by
`scripts/art/posters.mjs`.

## Type and marks

Newsreader, Inter and DM Mono, SIL Open Font License 1.1 (`assets/fonts`). The technology logos on the tools
page belong to their owners; they come from Simple Icons (CC0).

## The living background

The background environments are original code written for this site (`assets/js/environment.js`). They use no images,
models, textures or third-party code. Their direction was informed by reference screenshots and an art-direction note
supplied by the author (the note prepared with ChatGPT), which names artists and designers as sources of principles; no pixels, patterns or works
from any of them are used or copied.

| Environment | Technique |
|---|---|
| Living ink | One curve of thirty segments; distance field with noise bristles, bleed, spatter and two travelling accent pulses |
| Nocturne | Up to 1,150 birds, two triangles each. Each bird keeps apart from and aligns with near neighbours while following a place in a slowly moving band or wing. This is flocking, not an evolutionary or game-theoretic model |
| Kuro textile | A procedural height field of folds and pleats, lit from two sides, cut by an irregular silhouette |
| The void | An analytic twisting ribbon with reflected strip lights, and one soft line of light |
