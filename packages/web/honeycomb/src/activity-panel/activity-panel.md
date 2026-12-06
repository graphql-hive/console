The panel the bell opens: what is going on right now, then what happened, newest first. It holds no
data. The host passes the entries for the `filter` it is given and hears about everything else.

## What it shows

- Only the current organization, named in the tag beside the title.
- Right now sits on top, with at most three rows: what is still true, such as an alert firing or a
  channel not receiving. It stays until it is resolved.
- The log below is grouped by day: Today, Yesterday, This week, Earlier.
- Repeated publishes collapse into one row ("4 versions published to staging").
- A bar at the start of a row means you haven't seen it yet.
- The filter is All / Needs attention / Schema / Org. Needs attention carries its count.
- The panel has no shortcut of its own.

## The `···` menu

- Mark all as seen clears the unseen bars and the dot on the bell.
- Activity settings opens Profile settings › Activity, where each kind can be turned off.

## States

- `loading`: five skeleton rows.
- Nothing yet: the organization has no activity.
- Nothing needs attention: the Needs attention filter with nothing in it.
- `off`: the kind behind the filter is turned off in Activity settings. What needs attention still
  shows, with a link to turn the kind back on.

## Rows as links

Give an entry an `href`, and a `render` for a router's link, and its row is a real link: ⌘-click
opens a new tab. A plain click and <kbd>↵</kbd> still report through `onOpenEntry`.

## Keyboard

<kbd>↑</kbd> <kbd>↓</kbd> move through the rows, across Right now and the days, <kbd>Home</kbd> and
<kbd>End</kbd> jump to the first and last, <kbd>↵</kbd> opens the row and closes the panel, and
<kbd>esc</kbd> closes it and hands focus back to the bell.

## In the Header

Pass `headerOffset.sm` as `sideOffset`, so the panel opens 4px under the bar, and an `alignOffset`
that puts its end at the end of the header instead of the end of the bell. Clear the bell's `dot` in
`onOpenChange`: opening the panel is what marks activity as noticed.

What's new in the footer goes to the product changelog, not to more activity.

## Wording

The component holds no wording of its own. `labels` (`ActivityPanelLabels`) holds every word the
panel shows: the title, the filter names, the empty states, the footer hints. Strings with a name in
them are functions, such as `off.title(filter)`.
