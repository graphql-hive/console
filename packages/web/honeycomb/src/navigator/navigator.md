The panel the `ContextButton` opens. It is one panel with views: places (projects, targets and
graphs side by side), the organization switcher behind the name at the top, and Pinned behind the
bar at the foot.

## Places

From the handoff doc:

- No search field. Typing hands off to ⌘K with the typed text and the Places tab.
- The organization switcher is 52px at the top of the Projects column.
- Projects, then Targets, then Graphs. Graphs are only switched here.
- Columns are capped at 312px, and each list scrolls in its own column.
- Hovering a row shows its pin button. Project and target rows also show a house icon that opens
  that overview.
- Each column head has a quiet docs icon with a tooltip ("What's a project?", "What's a target?",
  "What's a graph?") that opens the docs page.
- A Pinned bar sits at the foot (<kbd>⌘</kbd> <kbd>P</kbd>).
- An All projects link at the foot of the Projects column opens the organization's Projects page.

## Choosing a row

- Clicking a project shows its targets, and clicking a target shows its graphs. The panel stays
  open.
- Clicking a graph opens it. The house icon on a project or target opens that one directly.
- With the keyboard, <kbd>↑</kbd> <kbd>↓</kbd> move through a column and the next column follows
  along, <kbd>←</kbd> <kbd>→</kbd> change column, and <kbd>↵</kbd> opens the row the focus is on,
  whichever column it is in.

## Organizations

Click the organization at the top left and the panel narrows into the switcher. The list shows the
plan, the role and a check on the current organization, plus Create organization. Typing filters the
list. When nothing matches, it shows one line saying so (`view=orgs-empty` in Figma). <kbd>↵</kbd>
switches, and <kbd>esc</kbd> goes back to places; a second <kbd>esc</kbd> closes the panel.

## Pinned

Pass `pins` and places gets the Pinned bar; the bar, its keys (<kbd>⌘</kbd> <kbd>P</kbd>) or
`defaultView="pins"` open the Pinned view. From the handoff doc:

- Your pins in the current organization only. The top row is "‹ Pinned" and the count. There is no
  filter field; ⌘K's Pinned tab covers that.
- Ungrouped comes first, then your own groups. Ungrouped has no caret and no `···`.
- Show by: Groups / Project / Target. Project and Target are read-only arrangements; only Groups can
  be edited, so New group is off in the other two.
- Click a group's header to collapse it. Double-click its name to rename it: <kbd>↵</kbd> keeps the
  name, <kbd>esc</kbd> drops the change.
- Each group's `···` menu (also on right-click) has Rename, Share with team (later) and Delete
  group. Delete group removes its pins too, behind a Dialog that says so.
- Hovering a pin lifts it and shows copy link and unpin.
- <kbd>↑</kbd> <kbd>↓</kbd> move through the pins across groups, <kbd>⌫</kbd> unpins, <kbd>↵</kbd>
  opens, and <kbd>esc</kbd> goes back to places.

The Navigator keeps no pins. The host passes them and hears `onUnpin`, `onCreateGroup`,
`onRenameGroup` and `onDeleteGroup` (after the person confirmed).

## In the Header

Pass `headerOffset.md` as `sideOffset`, so the panel opens 4px under the bar with its left edge at
the Context button.

## Typing

Pass `onType` and a letter typed in places closes the panel and hands the text over, so the host can
open the CommandMenu with it on the Places tab.

## Not built yet

Dragging: moving a pin between groups and reordering groups come next, with the grip on a hovered
pin. Until then "Drag pins here" in an empty group is only a label. There is no way to move a pin
with the keyboard yet (Jon, 4 Dec 2026: pointer only for now).
