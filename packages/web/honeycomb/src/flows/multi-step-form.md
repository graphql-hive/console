A form that takes three steps, doable from start to finish without the pointer. Nothing here is a
new component: one `Form` holds the `Steps`, the step's fields and the buttons, and the last step
reads the answers back with `ReviewRows`. The permissions step uses `SettingRow`s as a stand-in for
the permissions control, which is not built yet. The form sits in a `Sheet`, which gives it its
title and description; the `Form` inside keeps its own buttons, so <kbd>↵</kbd> in a field moves on.

## Create a role

Hide the foundry's Controls panel first: the sheet and the toast sit at the end edge, under it.
<kbd>Tab</kbd> to New role and press <kbd>↵</kbd>. The sheet opens with the focus in the Name field.

- Press <kbd>↵</kbd> with the field empty: the field says what is missing and you stay on step 1.
  Type `Admin` and press <kbd>↵</kbd>: it is a built-in name, so you still stay.
- Type a name of your own and press <kbd>↵</kbd>. You are on step 2 and the focus is on the first
  permission.
- <kbd>Tab</kbd> between permissions and press <kbd>Space</kbd> to allow one. The greyed-out one is
  skipped. <kbd>Tab</kbd> to Next and press <kbd>↵</kbd>.
- Step 3 reads your answers back. <kbd>Tab</kbd> to Back and press <kbd>↵</kbd> to change something:
  what you entered is kept.
- On step 3, <kbd>Tab</kbd> to Create and press <kbd>↵</kbd>. The button waits, a toast confirms the
  role, the sheet closes and the focus is back on New role.
- Open it again and press <kbd>esc</kbd> on any step, or Cancel on the first: the sheet closes and
  the next one starts empty.
