A form that takes three steps, doable from start to finish without the pointer. Nothing here is a
new component: one `Form` holds the `Steps`, the step's fields and the buttons, and the last step
reads the answers back with `ReviewRows`. The permissions step uses `SettingRow`s as a stand-in for
the permissions control, which is not built yet. In Figma the form sits in a sheet; here it is in a
Card until the Side panel exists.

## Create a role

Focus starts in the Name field.

- Press <kbd>↵</kbd> with the field empty: the field says what is missing and you stay on step 1.
  Type `Admin` and press <kbd>↵</kbd>: it is a built-in name, so you still stay.
- Type a name of your own and press <kbd>↵</kbd>. You are on step 2 and the focus is on the first
  permission.
- <kbd>Tab</kbd> between permissions and press <kbd>Space</kbd> to allow one. The greyed-out one is
  skipped. <kbd>Tab</kbd> to Next and press <kbd>↵</kbd>.
- Step 3 reads your answers back. <kbd>Tab</kbd> to Back and press <kbd>↵</kbd> to change something:
  what you entered is kept.
- On step 3, <kbd>Tab</kbd> to Create and press <kbd>↵</kbd>. The button waits, a toast confirms the
  role, and the form starts over. Hide the foundry's Controls panel to see the toast.
