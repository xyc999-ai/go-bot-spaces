# 云屿漫游 / Cloud Isles

An explorable voxel island with an arrival camera, a visible explorer, walking,
sprinting, jumping, landmarks, light changes and block building. Phones use a
movement stick, drag-to-look and touch buttons. The camera starts with the whole
island before handing control to the player.

```sh
npm ci
npm test
npm run build
npm run dev
```

The complete static output is `dist/`. Three.js and OrbitControls use standard npm imports and Vite bundling. All
terrain, pixel textures, water, animals and environmental sounds are generated
locally; no original-site scripts or online assets are needed.

In a Space, player progress and block edits use the existing Space SDK's private
JSON. Standalone development uses a browser-local save. Neither kind of save is
included in a public package. Source files remain editable after installation.

See `SOURCE.md`, `LICENSE` and `public/THREE-LICENSE.txt` for original scene
attribution, Go Bot additions and third-party notices.
