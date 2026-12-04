# 滑板公园 / Skate Park — sources

Original project: **Shopify BFCM 2026**, https://bfcm.shop/ (https://bfcm.shopify.com/).
Original browser client, park layout, rider, animation, textures, sound, music and
fonts are attributable to Shopify and their respective authors. This adaptation
is not an independently authored recreation of the original game.

The delivered JavaScript modules were extracted and formatted into editable
source files. Original TypeScript and original identifier names were unavailable;
no source-map recovery is claimed. Three.js 0.187.0, React/ReactDOM 19.2.6,
Scheduler 0.27.0, Zustand and Rapier 0.20.0 are ordinary pinned npm dependencies.
The original customized React Three Fiber renderer and virtual shadow/material
logic are retained as recovered source (`src/engine/renderer.js`,
`src/virtual-shadows.js`, and the rendering sections of `src/world.js`).
Compatibility export names bridge the recovered code to those npm libraries.

Changes: independent HTML/Vite entry, relative local resources, one-button start,
single-player state container with no transport or cross-tab sharing, Space SDK
JSON persistence, removed original analytics entry, unlettered scene elements and blank wearable-logo overlays.
`modeling/create-elements.py`, `modeling/park-elements.blend` and
`public/models/*.glb` are newly created with Blender through Blender MCP.
No original site attribution is inserted into the game UI; this file and the
market description record provenance.

The root repository MIT license does not relicense the original Shopify game,
assets, music or fonts. Retained npm libraries keep their own notices in
`public/THIRD_PARTY_LICENSES.txt`. Upstream code/assets are not represented as
MIT merely because this repository has an MIT license.
