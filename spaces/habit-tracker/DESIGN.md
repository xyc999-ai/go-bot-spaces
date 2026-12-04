# Habit Tracker: prototype-led design

Reference: [Morning Routine App UI](https://dribbble.com/shots/27582609-Morning-Routine-App-UI).
The Today and Choose a Mission screens are the visual baseline. Taste guidance
assists with hierarchy, focus, spacing and verification; it does not replace them.

The reference separates a rounded white date header from a very light gray body.
Individual dates are tall capsules with circular day numbers. Habit rows are white,
borderless and rounded, with illustrative icons, quiet time labels, regular-weight
names and thin completion rings. Its selection page uses two columns of white
cards, larger illustrations, centered names and short descriptions.

The implementation follows that structure. The former colored hero banner and
extra decorative landscape are removed. Existing functions determine the changes:
Today, Calendar and My habits are navigation destinations; statistics appear after
the daily list or alongside it on desktop. The exercise-video mission from the
reference is not a habit-tracker feature, so it is not reproduced as a fake player.

| Role | English | Simplified Chinese |
| --- | --- | --- |
| Face | Outfit Variable | Noto Sans SC Variable |
| Today heading | 30px / 330, -0.015em tracking | 26px / 400, +0.025em tracking |
| Habit name | 17px / 350, 1.35 line height | 16px / 400, 1.55 line height |
| Time | 14px / 300 | 13px / 350 |
| Form label / value | 14px / 400; 16px / 350 | 14px / 400; 16px / 400 |

All fonts ship with the app; synthetic bold is disabled. User-entered names remain
unchanged during a language switch. Dates and time formats adapt to the language.
Body text uses rem-based sizes and respects the browser's base font preference.

Containers use 23–26px corners for white cards, 34px for the larger mobile header,
and circles only for dates and completion marks. Full-size tap targets surround
smaller completion rings. Lucide is used for controls; generated illustrative icons
are content assets, not a second navigation icon system. See `ARTWORK.md`.

Checks cover both languages, 320/390/768/1024/1440px layouts, keyboard focus after
check-in, real SDK persistence and retry, and visual/contrast inspection. Fresh
installations are empty; market images use isolated fixtures only.
