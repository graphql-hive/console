Does something on the page it is on. To take someone to another page, use Link.

## Variants

`primary`, `soft`, `secondary`, `ghost` and `danger`. `secondary` is the default. Use one `primary`
per view. `danger` is for an action that destroys something.

## Sizes

`md` and `sm`. An icon-only button also has `xs` for tight places, which is drawn for `ghost` only.

## Icon only

Pass `iconOnly` with an `icon` and a `label`. The label is required because an icon alone says
nothing to assistive technology. `dot` marks unseen activity; say so in the label too, such as
"Activity, 3 new".

```tsx
<Button iconOnly variant="ghost" icon="gear" label="Settings" />
```

## Shortcut

`shortcut` shows the keys as keycaps after the label. It only shows them: the button does not listen
for the keys.

## Split

`split` adds a second click target at the end, usually a menu of other ways to do the same thing.
Give it `items`, the same entries `Menu` takes, to open them in a menu, or an `onClick` for a
segment that does something else.

## Disabled

A disabled button is the resting look at half opacity. When there is a reason the person can act on,
pass `focusableWhenDisabled` and wrap the button in a Tooltip that says why.

## Open

While the menu or popover a button opened is showing, the button keeps its pressed fill. Menu and
Popover set this on their trigger for you.

## On

A `ghost` button with `aria-pressed` is a toggle. While it is on it takes the lime soft fill, as the
pin of a pinned page does. The other variants have no on state.
