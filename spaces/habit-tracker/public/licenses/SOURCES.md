# Sources and third-party notices

Application code: Go Bot contributors, MIT (see `LICENSE`).

Visual reference: [27582609-Morning-Routine-App-UI](https://dribbble.com/shots/27582609-Morning-Routine-App-UI).
This is an independently implemented application, adapted to its actual functions.
No reference screenshots, original application code, logos or mockup devices are included.

Design guidance: [design-taste-frontend](https://github.com/Leonxlnx/taste-skill/blob/main/skills/taste-skill/SKILL.md).
Used for typography, spacing, contrast, focus and restrained motion. This is a working
application, so marketing-site page structures and rules do not dictate its UI.

Bundled runtime dependencies (pinned in `package-lock.json`):

- React / React DOM 19.3.1: MIT, Meta Platforms, Inc. and affiliates.
- Lucide React 1.87.0: ISC, Lucide Icons and Contributors.

- @fontsource-variable/outfit 5.3.0: SIL Open Font License 1.1.
- @fontsource-variable/noto-sans-sc 5.3.1: SIL Open Font License 1.1.

Vite is a build tool, not a runtime network dependency. Full runtime license texts
are copied into `public/licenses/` and the built app. Chinese and English fonts
are bundled rather than relying on system font substitutions or a CDN.

## Habit illustrations

The six transparent miniature illustrations in `src/assets/` were created for this
application with the built-in image-generation tool. They echo the reference’s
illustrative icon role; no reference artwork was copied. See [ARTWORK.md](ARTWORK.md)
for the prompts and file map. Raster copies are resized to 256px with alpha intact
for shipping; navigation and controls remain separate Lucide vectors.
