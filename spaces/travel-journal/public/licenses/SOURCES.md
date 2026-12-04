# Sources and third-party notices

Application code: Go Bot contributors, MIT (see `LICENSE`).

Visual reference: [27548895-Explore-the-World-Travel-App-UI-Concept](https://dribbble.com/shots/27548895-Explore-the-World-Travel-App-UI-Concept).
This is an independently implemented application, adapted to its actual functions.
No reference screenshots, original application code, logos or mockup devices are included.

Design guidance: [design-taste-frontend](https://github.com/Leonxlnx/taste-skill/blob/main/skills/taste-skill/SKILL.md).
Used for typography, spacing, contrast, focus and restrained motion. This is a working
application, so marketing-site page structures and rules do not dictate its UI.

Bundled runtime dependencies (pinned in `package-lock.json`):

- React / React DOM 19.3.1: MIT, Meta Platforms, Inc. and affiliates.
- Lucide React 1.87.0: ISC, Lucide Icons and Contributors.

- @fontsource-variable/urbanist 5.3.0: SIL Open Font License 1.1.
- @fontsource-variable/noto-sans-sc 5.3.1: SIL Open Font License 1.1.

Vite is a build tool, not a runtime network dependency. Full runtime license texts
are copied into `public/licenses/` and the built app. The reference’s exact font is unidentified; Urbanist is a similar substitute.
Chinese and English fonts
are bundled rather than relying on system font substitutions or a CDN.

## Bundled cover photography

Images were downloaded from Unsplash and resized by its image service. They are
application-owned cover presets, included in the package; they do not require a
runtime connection to Unsplash. They are covered by the [Unsplash License](https://unsplash.com/license),
not the application's MIT license. No people, logos or branded products are depicted.

| File | Original image |
| --- | --- |
| `src/assets/mountains.jpg` | https://images.unsplash.com/photo-1464822759023-fed622ff2c3b |
| `src/assets/lake.jpg` | https://images.unsplash.com/photo-1476514525535-07fb3b4ae5f1 |
| `src/assets/coast.jpg` | https://images.unsplash.com/photo-1507525428034-b723cf961d3e |

User-selected photos use the existing Space upload API and remain separate runtime
assets. Photo references are private JSON data, never part of a public Release.

## Glass background

`src/assets/forest-dusk.jpg` was created for this application with the built-in
image-generation tool. It is a real landscape composition with warm amber and dark
olive areas and naturally irregular light. It is used at its original exposure,
with a colorless frosted layer and no darkening overlay. It is included in
the app and does not load from an external service. Clear cover photos and private
uploads are separate foreground layers. See [ARTWORK.md](ARTWORK.md) for its prompt.
