A list of actions that opens from a trigger, with arrow keys, typeahead and Escape. For floating
content that is not a list of actions, use Popover.

## Rows

Pass the rows as `items`, top to bottom. An entry with no `type` is an action, or a link when it has
`href` or `render`. The other kinds say which they are, because they behave differently for keyboard
and screen reader users.

```tsx
<Menu
  trigger={<Button>Actions</Button>}
  items={[
    { label: 'Rename', icon: 'textbox', onSelect: rename },
    { type: 'checkbox', label: 'Show archived', checked, onCheckedChange },
    { type: 'radio', label: 'Sort by', value: sort, onValueChange: setSort, options: sorts },
    { type: 'submenu', label: 'Move to', items: groups },
    { type: 'divider' },
    { label: 'Delete', tone: 'danger', onSelect: remove }
  ]}
/>
```

| `type`     | Use                                                            |
| ---------- | -------------------------------------------------------------- |
| none       | An action, or a link when it has `href` or `render`            |
| `checkbox` | A list you pick several from                                   |
| `switch`   | A setting that is on or off                                    |
| `radio`    | A set of `options` where one is picked                         |
| `submenu`  | Opens another menu beside the row, with its own `items`        |
| `panel`    | Opens `content` beside the row, for a short form               |
| `group`    | A section: an optional `label` and its `items`                 |
| `divider`  | A line between groups                                          |
| `link`     | Takes you somewhere else instead of doing something here       |
| `info`     | Only says something, such as who is signed in. Can't be chosen |

The menu stays open after a checkbox, switch or radio row is chosen.

A `group` with a `label` can take `rule`, a line from the label to the end of the row, and `meta`, a
quiet word after the rule that says what kind of section it is, such as "collection". A
`MenuSectionHead` takes the same two.

Entries are drawn in the order given and keyed by their place, so keep a row's state (`checked`,
`value`) in the entry, not in the row.

## On an action

- `current` marks the page the person is on. `selected` shows a check, for the picked option in a
  list. They are different looks for different jobs.
- `tone: 'danger'` is for an action that destroys something.
- `trailingIcon`: `caret-right` opens another level, `arrow-up-right` leaves Hive.
- `typeLabel` is a quiet word at the row's end that says what kind of thing the row is, such as
  Target.
- `actions` are one or two icon actions that show while the row is hovered or focused. They can't be
  reached with the keyboard, so don't make them the only way to do something.
- For a link, pass `href`, and the router's link as `render`.

## Sections

A `group` entry is a section: an optional `label`, which also names it for assistive technology, and
its `items`. `tone: 'highlight'` sets the group on an inset band. `action` puts an icon-only action
at the end of the heading. A `divider` entry draws a line between groups.

`MenuSectionHead` is the same heading for a Popover.

## Panel parts

`MenuPanelHead`, `MenuFooter`, `MenuEmptyState` and `MenuSkeletonRow` are for a panel-size popover
built from menu rows. `MenuFooter` takes its key hints as `hints`, each `{ keys, label }`, and
`density="dense"` when it sits inside a popover that already has padding. Match `MenuSkeletonRow` to
the rows that will load, so the list doesn't jump when they arrive.
