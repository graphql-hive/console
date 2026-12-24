Children side by side, centered vertically.

`gap` is required and is a step of the spacing scale: `gap={2}` is 8px. For children one under
another use Stack, and for equal columns use Grid. The Stack page has the rules the three share.

- `align` is `center` by default. Use `start` when children of different heights read from the top,
  `baseline` for text of different sizes, and `stretch` when every child takes the row's height.
- `wrap` lets children go onto another line when the row is too narrow. Lines are the same `gap`
  apart as children are.

Row renders a `div`. Pass `render` for another element, such as a `label` around a control and its
text:

```tsx
<Row gap={2} render={<label />}>
  <Toggle />
  <Text>Compact rows</Text>
</Row>
```
