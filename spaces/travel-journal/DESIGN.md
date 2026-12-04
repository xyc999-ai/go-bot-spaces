# Travel Journal: reference-led composition

Reference: [Explore the World](https://dribbble.com/shots/27548895-Explore-the-World-Travel-App-UI-Concept).

This is a private travel notebook, rather than the reference's booking application.
Its trip creation, itinerary, memories and packing functions remain independent of
Go Bot agents and plugins. Reference controls are adapted to those actual functions.

## Phone composition

The reference and rendered phone screenshots were compared as complete phone
compositions at a similar width, rather than matching isolated controls. The app uses
20px gutters (16px on the narrowest phones), a two-line header, a 54px
search capsule, a 20px gap before 48px filters, and a separate collection heading.
The collection's 44px navigation targets retain comfortable touch access.

Trip cards form a native horizontal scroll-snap carousel. At 390px the active card
is approximately 304px wide and 410px tall, with 38px corners. Adjacent cards scale
to 0.895 and move down 23px; both values interpolate with native scroll position.
The photo remains sharp. Destination and status sit in small glass surfaces at the
top, leaving the lower title, date and action strip compact. The strip is inset
12px horizontally and 11px from the card bottom, rather than floating far inside
it. Longer titles can occupy two lines. Desktop cards grow without stretching the
phone composition across the screen.

Touch uses native scrolling and momentum; mouse drag, arrow buttons and keyboard
arrows provide alternatives. Keyboard navigation preserves focus. Reduced motion
removes the scale/lift effect and uses immediate scrolling.

## Navigation

The root has two destinations, Trips and Journal. Its compact glass dock shows
only icons, with translated accessible names and an orange circular current item.
Journal is a complete reading/writing workspace: search body/title/place/trip text,
filter by trip, read full text and uncropped photos, create, edit and delete. A new
entry selects its owning trip without opening that trip. Existing entries keep
their association; choosing another trip for a new draft preserves the text/photos
and brings its date into that trip’s range.

Reading opens the entry itself, not a trip-detail redirect. “View related trip” is
a secondary link to the trip itinerary; Back returns to Journal with its search and
trip filter retained. New records created for a different filtered trip reveal that
trip after saving. Reader save errors provide an in-place Retry action.

Records stay in the existing `trip.entries` arrays, with their IDs, photos and
creation times preserved. Global and trip-scoped editing use the same owner-aware
save/delete path. No second journal store or schema migration is introduced.
Packing stays inside the trip. Detail retains itinerary/journal/packing tabs and
hides the global dock. Empty journals offer writing directly; only a user with no
trips needs to create a trip first. Desktop places the same navigation in the header.

## Material layers

- `forest-dusk.jpg` is a newly generated, naturally uneven dusk landscape, selected
  from three complete in-app comparisons. Its dark canopy, left amber light and
  pale right-side opening come from the photograph. There is **no brightness/color
  filter and no dark or tinted overlay** on the background. A colorless 12px frosted
  layer softens it; the image itself stays unfiltered.
- Search, filters, circular utilities and card actions are nearly colorless glass:
  approximately 1–4% white fills, thin translucent rims and small inner highlights.
  Their dark and amber colors come from the image underneath, rather than painted
  dark-green fills. Local backdrop blur is restrained (3–6px on these controls).
- Cover photos and user-uploaded images stay sharp. A photo gradient protects title
  readability. Detail panels and dialogs retain their own reading surfaces.
- The orange accent identifies creation/save actions. No continuous animation or
  background parallax is used. Both standard and WebKit filter properties exist.

## Typography

The prototype does not identify its typeface. Urbanist Variable is a deliberately
similar substitute, selected by a same-text browser comparison with Outfit and DM
Sans; it is not claimed to be the original font. English uses a real italic face
for the list heading, regular controls, and 30px/700 card titles.

Chinese uses bundled Noto Sans SC Variable, with independently tuned upright
headings, tracking and line heights. Card titles use 24px/500 and a 1.4 line height;
metadata is smaller and lighter. CJK titles retain this treatment even if the user
switches the interface to English. Form values remain 16px. Synthetic bold is
disabled, and user-entered titles are never translated or rewritten on toggle.

Fonts, photos and artwork are bundled. The runtime needs no external font service.
See `SOURCE.md`, `ARTWORK.md` and `VERIFICATION.md` for attribution and checks.
