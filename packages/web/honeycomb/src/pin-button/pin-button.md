The pin button a page carries in its PageToolbar. It pins the page, says where the pin went, and
lets the person move it to a group without leaving the page.

## Pinning

- A click pins the page to Ungrouped. There is no step before it.
- A confirmation drops from the button for about four seconds: "Pinned to Ungrouped" and the page.
  It stays while the pointer or the focus is on it.
- The button turns lime while the page is pinned. A click then unpins, with no confirmation.
- Focus stays on the button when the confirmation opens. <kbd>Tab</kbd> reaches Change, and
  <kbd>esc</kbd> closes it.

## Changing the group

Change swaps the confirmation for the group picker, in the same place.

- The check marks the group the pin is in. <kbd>↵</kbd> picks the row that is lit, which starts on
  that group.
- Typing filters the groups. <kbd>↑</kbd> <kbd>↓</kbd> move through them.
- New group turns into a name field, filled with what was typed. <kbd>↵</kbd> makes the group and
  moves the pin into it; <kbd>esc</kbd> goes back to the list.
- After a pick the confirmation comes back with the new group's name.

Once the confirmation has gone, this button only unpins. It has no other way to the picker.

## What the host does

The button keeps no pins. Pass `pinned`, `groups` and `group`, and handle `onPinnedChange`,
`onGroupChange` (no id means Ungrouped) and `onCreateGroup`, which makes the group and moves the pin
into it.

## Wording

The component holds no wording of its own. `labels` (`PinButtonLabels`) holds every word the button
and its popup show. Strings with a name in them are functions, such as `pinnedTo(group)`.
