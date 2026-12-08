A short label that shows on hover and keyboard focus.

## Rules

- Keep it to a few words.
- It is not reachable by touch, so the control has to make sense without it.
- `keys` shows the shortcut that does what the control does. The tip then stays on one line.
- The child must take a ref and spread its props. Button and Link do.
- `disabled` turns the tip off without unwrapping the control.

## On a disabled button

A disabled button can't be focused, so its tip would never show for a keyboard user. Pass
`focusableWhenDisabled` to the Button:

```tsx
<Tooltip content="Only the owner can publish">
  <Button variant="primary" disabled focusableWhenDisabled>
    Publish
  </Button>
</Tooltip>
```

## Which floating component

- Tooltip: a few words about a control. Nothing in it can be clicked.
- Popover: content the person reads or works in.
- Menu: a list of actions.
