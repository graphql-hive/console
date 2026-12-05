A label and a caret that opens a menu. Pass the menu's rows as `items`, the same entries `Menu`
takes.

```tsx
<DropdownButton items={[{ type: 'radio', value: view, onValueChange: setView, options: views }]}>
  Operations & clients
</DropdownButton>
```

Without `items` it opens nothing by itself, and can be the `trigger` of a Popover.

## Which style

- `raised` is the default: a white button with a shadow, for the page background.
- `inset` is for a white surface such as a Card or a panel, where `raised` would disappear. It has
  an inset fill and no shadow.

## Which one: this or Button

Use the Dropdown button when the label names what is picked or what the list holds, such as a filter
or a view. Use a `Button` with `split` when the label is an action and the menu holds other ways to
do it.

## States

- While its menu is showing, the button keeps its hover fill and takes an edge. The menu sets this.
- Disabled is the resting look at half opacity.
- A label too long for the room it has ends in an ellipsis. The caret always shows.
