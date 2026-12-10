The Apps pages of a target. Apps, on `PageWide`, is every app deployment, newest first, in one
table. Rules, on `PageArticle`, is when `hive app:retire` lets a deployment go: one `AppRetireRule`
block beside a note.

## Try

- On Apps, open Filter and type an app's name under App, tick a Status, and turn on Not used. Each
  is a chip, and Not used keeps the active deployments nobody used in 30 days.
- Press Load more at the foot of the table.
- Set `state` to `not used`, `nothing matches`, `none yet`, `no schema yet`, `loading` and
  `couldn’t load`. On `none yet`, press Copy.
- On Rules, change a number: Save turns on and the text beside it reads Unsaved changes. Press Save.
- Clear a number, or type 101 as the share of traffic: the field says what is wrong and Save does
  nothing.
- Turn the switch off: the rules under it go, and Save keeps the switch.
- Set `state` to `view only`, `loading` and `couldn’t load`.

## Stand-ins

- Figma draws twelve of the 47 deployments. The other 35 are invented, all retired.
- Figma draws the Filter button and three chips, but no menu or panels. App is a typed text, Status
  is ticks, and Not used is a switch in the menu. The icons on the Not used and Status chips are
  guesses.
- Couldn't load isn't drawn on either page: the Apps block shows its own error with Retry, and Rules
  shows a danger Banner with Retry.
- Created is drawn as sorted, newest first. No other sort is drawn, so the heading does nothing.
- The headline counts the drawn deployments and doesn't follow the filters.
- A row goes nowhere until the deployment page is built.
- On Rules, the rules hide while the switch is off, as the fields on Check rules do. Figma draws the
  switch on only. Loading, the field errors, Saving and the saved toast aren't drawn.
- The docs links are placeholders.
