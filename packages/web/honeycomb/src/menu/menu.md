A list of actions that opens from a trigger, with arrow keys, typeahead and Escape. For floating
content that is not a list of actions, use Popover.

## Which row

The rows are separate components because they behave differently for keyboard and screen reader
users. In Figma they are one component, MenuRow.

| Row                                | Use                                                            |
| ---------------------------------- | -------------------------------------------------------------- |
| `MenuItem`                         | An action, or a link when it has `href` or `render`            |
| `MenuCheckboxItem`                 | A list you pick several from                                   |
| `MenuSwitchItem`                   | A setting that is on or off                                    |
| `MenuRadioGroup` + `MenuRadioItem` | A set of rows where one is picked                              |
| `MenuSubmenu`                      | Opens another menu beside the row                              |
| `MenuLink`                         | Takes you somewhere else instead of doing something here       |
| `MenuInfo`                         | Only says something, such as who is signed in. Can't be chosen |

The menu stays open after a checkbox, switch or radio row is chosen.

## On a MenuItem

- `current` marks the page the person is on. `selected` shows a check, for the picked option in a
  list. They are different looks for different jobs.
- `tone="danger"` is for an action that destroys something.
- `trailingIcon`: `caret-right` opens another level, `arrow-up-right` leaves Hive.
- `actions` are one or two icon actions that show while the row is hovered or focused. They can't be
  reached with the keyboard, so don't make them the only way to do something.

## Sections

`MenuGroup` is a section: an optional `label`, which also names it for assistive technology, and its
rows. `tone="highlight"` sets the group on an inset band. `MenuDivider` draws a line between groups.

`MenuSectionHead` is the same heading for a Popover. In a Menu, give `MenuGroup` a `label` instead.

## Panel parts

`MenuPanelHead`, `MenuFooter` with `MenuHint`, `MenuEmptyState` and `MenuSkeletonRow` are for a
panel-size popover built from menu rows. Match `MenuSkeletonRow` to the rows that will load, so the
list doesn't jump when they arrive.
