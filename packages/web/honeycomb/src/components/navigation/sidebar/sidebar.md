The navigation for the place you are in: its sections, and the pages of the current one.

## What it takes

- `items`: the sections. The first is the place's home.
- `footerItems`: sections kept at the bottom under a divider, such as Settings.
- `pages` on a section: they show while the section, or one of its pages, is current.
- `current` on a section or page: the page the person is on.

Each section and page renders an `a`. Pass the router's link through `render`.

## Collapsed

`collapsed` shows the rail of icons. A section without pages then shows its label and shortcut in a
tooltip. A section with pages opens them in a flyout beside it, on hover and on keyboard focus.

`onCollapsedChange` adds the control that collapses and expands the sidebar. `collapseKeys` are the
keys that do the same, shown in the control's tip.

## Keyboard

- Up, Down, Home and End move between the links.
- In the rail, Right moves into a section's flyout; Left and Escape move back.
- `shortcutKey` on a section is a single key that goes to it from anywhere on the page. It is
  ignored while typing in a field.

## The previews

Organization, Project and Target are the sidebars of the three kinds of place. Item Playground,
Items and Page Items show the rows on their own. Flows / MovingAround wires a sidebar to a page so
you can click through it.

## Wording

The component holds no wording of its own. With `onCollapsedChange`, `labels` (`SidebarLabels`)
names the collapse control in both states.
