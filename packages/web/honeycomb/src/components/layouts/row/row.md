Children side by side, centered vertically.

`gap` is required and is a step of the spacing scale: `gap={2}` is 8px. For children one under
another use Stack, and for equal columns use Grid. The Stack page has the rules the three share.

Row renders a `div`. Pass `render` for another element, such as a `label` around a control and its
text:

```tsx
<Row gap={2} render={<label />}>
  <Toggle />
  <Text>Compact rows</Text>
</Row>
```
