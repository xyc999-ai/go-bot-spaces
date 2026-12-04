# Verification — 2026-12-04

The checks below were run against this local source and its complete Vite output.
Release publication is a separate maintainer action after review.

- `npm test` in this project: **10 passed**. Includes domain calculations and
  SDK read/write serialization, retry, namespace preservation and local preview fallback.
- `npm run build` and `node scripts/pack.mjs travel-journal`: **passed**. Dependencies are
  exact and agree with `package-lock.json`. Source and complete app are packaged separately.
- Repository `npm test`: **2 passed**, covering packaging/path constraints.
- Browser flows at **390×844** with mobile/touch enabled and **1440×1000**: **passed**.
  Multiple trips, date range validation, per-day plans and reordering, private photo journal creation/reload, packing state, editing and deletion. Date range changes identify out-of-range records before removal.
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
- Travel photo upload was exercised through the real Host asset endpoint; its JSON
  stored an asset reference and the uploaded image remained separate from the app.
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

## Reference refinement and global navigation

- Compared the original phone composition with sequential real-browser screenshots:
  header spacing, search/filter gaps, collection heading, card width/height/corners,
  title/date/action insets, neighboring-card offset and the bottom dock.
- Generated three irregular dusk landscapes and compared them in the same UI.
  Selected the wooded valley. Computed-style checks confirm background image
  `filter: none` and a transparent, untinted backdrop pane; no darkening mask.
- Urbanist and Noto Sans SC were confirmed as bundled rendered browser fonts,
  including true Latin italic and the intended CJK title weight in English mode.
- Native touch swipe, mouse drag/click suppression, keyboard navigation, first/last
  bounds, filtering, empty/single results and reduced-motion behavior: **passed**.
- Chinese/English layouts at 320/390/430/768/1440px: **passed**. Additional 390×667,
  390×740, 320×844 and 430×932 checks confirmed 13–14px between the main photo card
  and the dock, and correct alignment of the last carousel card.
- Two icon-only global destinations have translated accessible names. Both languages
  passed direct journal reading/editing/deletion, owner selection for new entries,
  combined body search/trip filtering, secondary trip navigation and return context.
  Packing is reachable in trip detail, with its existing records preserved.
- Axe found no violations in the checked root/collection views in both languages,
  or the itinerary, journal, packing and editors checked in English. This remains
  a scoped browser check rather than a complete accessibility audit.
- The final built package was installed through the actual Host market/store:
  116 complete app resources served successfully, private data initially empty.
  Real opaque-sandbox SDK journal/image access survived reload. Global and trip
  edits changed the same record; read failures recovered without default writes,
  and a failed save was retried directly inside the reader. User-uploaded photos
  remained separate Host assets.


## Independent Journal workflow

- Full create/read/edit/delete and photo flows passed in both languages at 390px
  and 1440px. Canceling deletion retained the record. Editing/deleting a record
  never touched a different trip, including records sharing the same local ID.
- Full-body reading retained line breaks and the end of long text; gallery images
  decoded in the reader. Changing a new draft’s selected trip retained its text
  and photos and applied that trip’s date bounds.
- Trips, Journal, reader, editor and new-entry form passed overflow checks at
  320/390/768/1440px; checked Chinese/English views had no axe WCAG A/AA findings.
- SDK verification used a temporary actual Host store/installer and opaque iframe.
  Photo JSON contained an asset ID, and a separate JSON namespace stayed intact.
  The simulator was not operated again during this change.
