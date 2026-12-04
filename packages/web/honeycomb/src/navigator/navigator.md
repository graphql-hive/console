The panel the `ContextButton` opens. It is one panel with views: places (projects, targets and
graphs side by side) and the organization switcher behind the name at the top. The pins views come
with Pins.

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

## In the Header

Pass `headerOffset.md` as `sideOffset`, so the panel opens 4px under the bar with its left edge at
the Context button.

## Not built yet

- Typing in places does not hand off to ⌘K. That comes with the CommandMenu.
- The Pinned bar calls `pinned.onOpen`; the pins views come with Pins.
- The find field in the switcher is drawn here. It becomes the Search field component (`bar`) when
  that is built with the CommandMenu.
