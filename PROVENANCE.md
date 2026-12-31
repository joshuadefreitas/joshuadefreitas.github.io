# Artwork, type and data: where everything comes from

Recorded 29 and 30 November 2026; updated 30 December 2026. The site uses no stock photograph, downloaded model or downloaded texture. The supplied author portrait is a photograph; the home-page Ink dragon plate is AI-generated, as described below.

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
rendered in Blender 4.1.1 (Cycles, OpenImageDenoise). The background behind the home page opening (`assets/js/field.js`) is
an original threshold-cascade drawing computed in the browser. None of these uses a photograph, downloaded model or texture, or generative-image model. The quotation in the
footer is from Adam Ferguson, *An Essay on the History of Civil Society* (1767), which is in the public domain.

Night tide (`assets/studio/night-tide.webp` and `night-tide-s.webp`) was generated for this website using ChatGPT image generation on 30 December 2026. It is a synthetic photographic study, not a photograph of an actual place; derivatives are compressed and resized for the web. Ink dragon (`assets/studio/ink-dragon.webp` and `ink-dragon-s.webp`) is an AI-generated Japanese ink-inspired artwork made with ChatGPT image generation, with crimson accents added in a second pass. It is not a photograph of a physical painting. The original black ink composition and earlier Night tide assets are retained separately. The Palinoir plate (`assets/js/palinoir-plate.js`) is an original seeded graph illustration, drawn live. Red pulses show shortest-hop propagation, not a calibrated economic model or captured native-app output.

The site serves colour-converted copies. In `assets/art-red`, the lime areas of each artwork are mapped by hue to blood red and everything else to neutral grey. The `-mono.webp` files here are black-and-white. Nothing else is altered. The originals are kept unchanged.

## Portrait

`assets/img/portrait-*` is a photograph of the author, supplied by the author. It has only been cropped, resized and
compressed, and carries no metadata. It was not retouched or altered.

## Data

pytest is open-source software by its contributors (MIT licence). The figures use only its file-to-file
connections as read by static analysis; no pytest source code is reproduced.

The link-preview picture (`assets/img/social-card.png`) is a screenshot of the front page held at one moment, drawn by
`scripts/art/posters.mjs`.

## Type and marks

Newsreader, Inter and DM Mono, SIL Open Font License 1.1 (`assets/fonts`). The technology logos on the tools
page belong to their owners; they come from Simple Icons (CC0).
