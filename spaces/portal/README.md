# 传送门 / Portal

Summon two portals, throw them onto surfaces, and walk through linked rooms.
Four rooms and five edge effects are available. Phones use an on-screen movement
stick and drag-to-look; desktop controls use WASD, drag, Q and click.

```sh
npm ci
npm run build
npm run dev
```

`dist/` is the complete app: React, Three.js/TSL and scanned textures are local.
Dependencies use standard npm imports and are compiled by Vite from src/. No models, images or
scripts load from the original site. There is no retained portal-position save;
opening the scene starts a fresh exploration.

See `SOURCE.md`, `LICENSE` and `UPSTREAM-CREDITS.md` for original authors and
licenses. Go Bot's repository license does not replace those notices.
