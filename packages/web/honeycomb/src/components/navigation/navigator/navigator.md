The panel the `ContextButton` opens. It is one panel with views: places (projects, targets and
graphs side by side), the organization switcher behind the name at the top, and Pinned behind the
bar at the foot.

## Places

- No search field. Typing hands off to ⌘K with the typed text and the Places tab.
- The organization switcher is 52px at the top of the Projects column.
- Projects, then Targets, then Graphs. Graphs are only switched here.
- Columns are capped at 312px, and each list scrolls in its own column.
- Hovering a row shows its pin button. Project and target rows also show a house icon that opens
  that project's or target's Overview.
- Each column head has a quiet docs icon with a tooltip ("What's a project?", "What's a target?",
  "What's a graph?") that opens the docs page.
- A Pinned bar sits at the foot (<kbd>⌘</kbd> <kbd>P</kbd>).
- An All projects link at the foot of the Projects column opens the organization's Projects page.

## Choosing a row

- Clicking a project shows its targets, and clicking a target shows its graphs. The panel stays
  open.
- Clicking a graph opens it, on the page the person was on. The house icon on a project or target
  goes to that one's Overview, whichever page the person was on. Only the house does: it reports
  through `onOpenOverview`, and everything else through `onOpen`, which keeps the page.
- With the keyboard, <kbd>↑</kbd> <kbd>↓</kbd> move through a column and the next column follows
  along, <kbd>←</kbd> <kbd>→</kbd> change column, and <kbd>↵</kbd> opens the row the focus is on,
  whichever column it is in.

## Rows as links

Give a project, target, graph or pin an `href`, and a `render` for a router's link, and its row is a
real link, so ⌘-click opens it in a new tab. A plain click on a place row still reports through
`onOpen`, because the host decides which page to keep.

## Organizations

Click the organization at the top left and the panel narrows into the switcher. The list shows the
plan, the role and a check on the current organization, plus Create organization. Typing filters the
list. When nothing matches, it shows one line saying so. <kbd>↵</kbd> switches, and <kbd>esc</kbd>
goes back to places; a second <kbd>esc</kbd> closes the panel.

## Pinned

Pass `pins` and places gets the Pinned bar; the bar, its keys (<kbd>⌘</kbd> <kbd>P</kbd>) or
`defaultView="pins"` open the Pinned view.

- Your pins in the current organization only. The top row is "‹ Pinned" and the count. There is no
  filter field; ⌘K's Pinned tab covers that.
- Ungrouped comes first, then your own groups. Ungrouped has no caret and no `···`.
- Show by: Groups / Project / Target. Project and Target are read-only arrangements; only Groups can
  be edited, so New group is off in the other two.
- Click a group's header to collapse it. Double-click its name to rename it: <kbd>↵</kbd> keeps the
  name, <kbd>esc</kbd> drops the change.
- Each group's `···` menu (also on right-click) has Rename, Share with team (turned off) and Delete
  group. Delete group removes its pins too, behind a Dialog that says so.
- Hovering a pin, or moving the keys onto it, lifts it and shows copy link and unpin. <kbd>→</kbd>
  moves onto them, <kbd>←</kbd> back, and <kbd>↵</kbd> presses the one the keys are on.
- <kbd>↑</kbd> <kbd>↓</kbd> move through the pins across groups, <kbd>⌫</kbd> unpins, <kbd>↵</kbd>
  opens, and <kbd>esc</kbd> goes back to places.

The Navigator keeps no pins. The host passes them and hears `onUnpin`, `onCreateGroup`,
`onRenameGroup`, `onDeleteGroup` (after the person confirmed), `onMovePin` and `onMoveGroup`.

## In the Header

Pass `headerOffset.md` as `sideOffset`, so the panel opens 4px under the bar with its left edge at
the Context button.

## Typing

Pass `onType` and a letter typed in places closes the panel and hands the text over, so the host can
open the CommandMenu with it on the Places tab.

## Moving pins

Pass `onMovePin` and `onMoveGroup` and, in Show by Groups, pins and groups can be dragged.

- A hovered pin shows a grip in place of its icon. A drag starts from the grip only; the rest of the
  row is for opening the pin. Drag it within its group or into another one, Ungrouped and an empty
  or collapsed group included.
- The group under the pointer takes a 2px ring, and a line shows where the pin would land.
- Drag a group by its header to reorder the groups. Ungrouped stays first.
- A copy of the pin or the header follows the pointer, and the list scrolls when it is held near the
  top or bottom edge. Escape calls the drag off and leaves the panel on Pinned.
- It is built on pointer events, as the Dashboard is, so a mouse and a pen work alike. A finger
  can't start a drag yet: the grip shows on hover only, and a finger on a header scrolls the list.
- A finger drags a pin by its grip, which always shows where there is no hover.
- With the keyboard, <kbd>Alt</kbd> <kbd>↑</kbd> and <kbd>Alt</kbd> <kbd>↓</kbd> move the focused
  pin one place, into the next group at a group's edge, and move a group when its header has the
  focus. Each move is said to a screen reader (`labels.moved`, `labels.movedGroup`), and
  `labels.moveHint` names the keys.

## Wording

The component holds no wording of its own. `labels` (`NavigatorLabels`) holds every word of places
and the organization switcher, and `pins.labels` (`NavigatorPinsLabels`) those of the Pinned view.
Strings with a name or a number in them are functions, such as `targets.list(project)` and
`deleteDialog.body(pins)`, so the host writes its own plurals.
