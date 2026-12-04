The trigger of a menu or a select: a label and a caret. It opens nothing by itself. Pass it to
`Menu` as the `trigger`.

```tsx
<Menu trigger={<DropdownButton>Operations & clients</DropdownButton>}>
  <MenuItem>Operations</MenuItem>
  <MenuItem>Clients</MenuItem>
</Menu>
```

## Which style

- `raised` is the default: a white button with a shadow, for the page background.
- `inset` is for a white surface such as a Card or a panel, where `raised` would disappear. It has
  an inset fill and no shadow.

## Which one: this or Button

Use the Dropdown button when the label names what is picked or what the list holds, such as a filter
or a view. Use a `Button` with `split` when the label is an action and the menu holds other ways to
do it.

## States

- While its menu is showing, the button keeps its hover fill and takes an edge. `Menu` sets this.
- Disabled is the resting look at half opacity.
- A label too long for the room it has ends in an ellipsis. The caret always shows.
