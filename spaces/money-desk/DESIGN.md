# Money Desk: prototype-led design

Reference: [Expense Tracker App](https://dribbble.com/shots/27020063-Expense-Tracker-App).

The mobile reference has a purple balance header with white centered numerals,
a rounded light content surface entering below it, compact income/expense cards,
quiet transaction rows and a continuous white navigation bar. The report uses a
substantial category ring and colored category symbols, rather than a marketing
hero or an equal grid of generic dashboard cards.

The implementation follows that hierarchy. The original Plan/Settings functions
are not copied because this first version centers on manual entries and reports.
On phones, Overview and Reports flank a centered Add entry action; View all opens
the full filterable ledger. The desktop sidebar exposes all three views directly.
The bar is one surface, with no separate background blocks around each destination.
The action's circle is positioned at 50% of the viewport, independent of labels.

| Role | English / numerals | Simplified Chinese |
| --- | --- | --- |
| Face | Manrope 400/500/600 | Noto Sans SC Variable |
| Balance | 40px / 500 | Same numeral face |
| Income / expense amount | 21px / 600 | Same numeral face |
| Entry title | 14px / 500 | 14px / 400 |
| Section heading | 17px / 500 | 16px / 450, +0.02em tracking |
| Form value | 16px / 400 | 16px / 400 |

App surfaces use a restrained radius scale: 12px category tiles, 18px summary
cards, 22px main panels, and a 24px top edge on the shared navigation bar. A circle
is reserved for the main action. Phosphor business/navigation icons use duotone or
filled variants; Lucide remains for light utility controls. This exception was
explicitly retained after comparison. Currency stays CNY across language changes.

Taste guidance supports the user's reference: the reference's violet is retained,
not replaced by the skill's unrelated marketing-site palette restrictions. All
fonts and vectors ship locally. Reduced motion, labels, focus, contrast, small
screen geometry, real persistence and recovery are checked. No demo records are
shipped; market images show isolated sample data.
