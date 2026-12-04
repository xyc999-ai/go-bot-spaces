# Sources and third-party notices

Application code: Go Bot contributors, MIT (see `LICENSE`).

Visual reference: [27020063-Expense-Tracker-App](https://dribbble.com/shots/27020063-Expense-Tracker-App).
This is an independently implemented application, adapted to its actual functions.
No reference screenshots, original application code, logos or mockup devices are included.

Design guidance: [design-taste-frontend](https://github.com/Leonxlnx/taste-skill/blob/main/skills/taste-skill/SKILL.md).
Used for typography, spacing, contrast, focus and restrained motion. This is a working
application, so marketing-site page structures and rules do not dictate its UI.

Bundled runtime dependencies (pinned in `package-lock.json`):

- React / React DOM 19.3.1: MIT, Meta Platforms, Inc. and affiliates.
- Lucide React 1.87.0: ISC, Lucide Icons and Contributors.

- Phosphor Icons React 2.1.10: MIT. Used for the ledger’s navigation and business categories.

- @fontsource/manrope 5.3.0: SIL Open Font License 1.1.
- @fontsource-variable/noto-sans-sc 5.3.1: SIL Open Font License 1.1.

Vite is a build tool, not a runtime network dependency. Full runtime license texts
are copied into `public/licenses/` and the built app. Chinese and English fonts
are bundled rather than relying on system font substitutions or a CDN.
