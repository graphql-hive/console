The Apps pages of a target. Apps, on `PageWide`, is every app deployment, newest first, in one
table. Deployment, on `PageWide` with the 301 aside, is one of them: its operations beside what it
is and whether the app rules would let it be retired. Rules, on `PageArticle`, is when
`hive app:retire` lets a deployment go: one `AppRetireRule` block beside a note.

## Try

- On Apps, open Filter and type an app's name under App, tick a Status, and turn on Not used. Each
  is a chip, and Not used keeps the active deployments nobody used in 30 days.
- Press Load more at the foot of the table.
- Set `state` to `not used`, `nothing matches`, `none yet`, `no schema yet`, `loading` and
  `couldn’t load`. On `none yet`, press Copy.
- On Deployment, press a row to read its document, then Load more. Open Filter and type
  `User.fullName` under Field: the headline counts the operations that read it.
- Press Retire: the command sits under the action, with whether the app rules would refuse it. Set
  `state` to `pending` for Publish, and to `retired` for neither.
- Set Deployment's `state` to `never used`, `unused`, `no operations`, `not found`, `loading` and
  `couldn’t load`, and `form` to `open`.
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
- On Deployment, Figma draws ten operations and only checkout's whole document. The other documents,
  the fields each one reads and every operation past the tenth are invented.
- An open row's document has no line numbers. Figma draws them.
- Figma draws the Filter button and one chip of each kind, but no menu or panels. Field and
  Operation are typed texts.
- Figma draws five deployments. Any other one gets its headline, facts and answer from its row in
  the list, without times of day or a Created fact under Can it be retired.
- The Retire note is drawn for a deployment the rules refuse. What it says for Maybe is invented,
  and for Yes it leaves the sentence out.
- Loading and couldn't load aren't drawn. Open in Lab goes nowhere until the Lab is built.
- On Rules, the rules hide while the switch is off, as the fields on Check rules do. Figma draws the
  switch on only. Loading, the field errors, Saving and the saved toast aren't drawn.
- The docs links are placeholders.
