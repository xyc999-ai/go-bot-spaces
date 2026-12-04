# Verification — 2026-12-04

The checks below were run against this local source and its complete Vite output.
Release publication is a separate maintainer action after review.

- `npm test` in this project: **7 passed**. Includes domain calculations and
  SDK read/write serialization, retry, namespace preservation and local preview fallback.
- `npm run build` and `node scripts/pack.mjs money-desk`: **passed**. Dependencies are
  exact and agree with `package-lock.json`. Source and complete app are packaged separately.
- Repository `npm test`: **2 passed**, covering packaging/path constraints.
- Browser flows at **390×844** with mobile/touch enabled and **1440×1000**: **passed**.
  Manual CNY entries, exact cents, income/expense changes, edit/delete, monthly balance, category reports, filtering and search. The phone bar uses Overview / Add entry / Reports; View all reaches the ledger.
- Chinese/English toggle, reload persistence, page `lang`, locale formatting and
  translated forms/navigation: **passed**. User-entered text is deliberately preserved.
- Layout checks at **320, 390, 768, 1024 and 1440px**; detailed views/forms at
  320/390/768/1440px: **passed**, with no document-wide horizontal overflow.
- Axe WCAG 2 A/AA and 2.1 AA: **no violations in the checked mobile views/forms**.
  Both languages were checked on the main view; every functional section and editor
  was checked in English. This is not a claim of a complete accessibility audit.
- Actual rendered font inspection via browser platform-font data confirmed the
  bundled CJK and Latin faces and intended weights, rather than system substitution.
- Actual Go Bot Space store and market installer, opaque sandbox iframe, injected
  SDK, complete resource serving, persistent JSON, refresh and transient read/write
  failures: **passed**. Browser localStorage was unavailable in the sandbox; the
  application still worked. New installed data was empty before interaction.
- Market screenshots were captured from the real UI with isolated local fixtures.
  Fixture JSON and private Host data are not included in this source or package.

The real-Host integration used a temporary local store, its actual HTTP handlers
and runtime bridge. Browser checks used local Chrome; physical iOS/Android devices
were not part of this pass. Standalone preview data is browser-local; production
persistence uses the existing Space SDK.

Reproduce core checks from this directory with `npm ci`, `npm test` and
`npm run build`. For review, run `npm run dev`. To repeat interaction checks,
start fresh, switch language, perform the operations listed above, reload, then
verify the same records, settings and totals remain. An installed Host instance
should start empty, save through SDK, and recover from a failed read without writing
defaults over the existing document.
