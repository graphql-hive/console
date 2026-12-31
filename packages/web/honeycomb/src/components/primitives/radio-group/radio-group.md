One choice out of several. `RadioGroup` takes its options as an array and is controlled: `value` and
`onValueChange`.

```tsx
<RadioGroup
  aria-label="Retention"
  value={retention}
  onValueChange={setRetention}
  options={[
    { value: '7d', label: '7 days' },
    { value: '30d', label: '30 days' }
  ]}
/>
```

## Kinds

- `radio` is the 16px control with its label beside it.
- `card` is a whole card that selects. An option's `label` is the card's title, `description` is the
  line under it, and `content` takes anything more, such as a price.

## Direction

Options run down the page. With `direction="row"` radios sit side by side and wrap, and cards share
the row's width equally.

## Disabled

`disabled` on the group turns every option off; `disabled` on an option turns off that one. A
disabled radio is at half opacity. A disabled card sits on the inset fill with no shadow.

## Keyboard

<kbd>Tab</kbd> enters the group on the chosen option and leaves it again. The arrow keys move the
choice. In a card the focus ring goes around the whole card.

Name the group with `aria-label`, or with `aria-labelledby` when a visible label sits above it.
