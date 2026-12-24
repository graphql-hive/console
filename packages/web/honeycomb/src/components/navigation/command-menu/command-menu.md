The ⌘K menu. It sits over a scrim, 120px from the top of the window, and closes on <kbd>esc</kbd> or
a click outside.

It holds no data and does no searching. The host passes `groups`, the results for the `query` and
`tab` it is given, and gets `onSelect` when one is chosen.

## What it shows

- Tabs: All / Pinned / Places. The Pinned tab count matches the Pinned view.
- With no query it shows your pins. Typing searches pins first, then places.
- Hovering a pin row shows copy link and unpin. Copying swaps the row's type for "Link copied ✓".
- There's no "This page" section.

Pages are results too, with the type Page, and can be found by other words: CDN by "connect",
Composition by "version" and "upgrade", the organization's Projects page by "projects".

## Keyboard

Focus stays in the query the whole time.

- <kbd>↑</kbd> <kbd>↓</kbd> move through the results, across groups.
- <kbd>↵</kbd> opens the row.
- <kbd>→</kbd> moves onto the row's actions (copy link, then pin or unpin) once the caret is at the
  end of the query, <kbd>←</kbd> moves back, and <kbd>↵</kbd> runs the action it is on.
- Clicking a tab hands focus back to the query. With the keyboard, <kbd>Tab</kbd> reaches the tabs
  and the arrow keys switch them.

## Rows as links

Give a result an `href`, and a `render` for a router's link, and its row is a real link: ⌘-click
opens a new tab and the address can be copied. A plain click and <kbd>↵</kbd> still report through
`onSelect`.

## States

`loading` shows five MenuSkeletonRows. A query with no results shows "Nothing matches" with the
query in it. No query and nothing to list shows "No pins yet", which says how to pin and that typing
searches.

## Opening it

The menu is controlled: the host owns `open`. In the Header, the `SearchTrigger` opens it on click
and on its `keys`.

## Wording

The component holds no wording of its own. `labels` (`CommandMenuLabels`) holds every word the menu
shows: the placeholder, the row actions, the empty states, the footer hints. Tab and group names
come with `tabs` and `groups`.
