Children one under another, each filling the width.

## The layout primitives

Stack, Row and Grid set the space between components. A component's own styles don't set outer
margins, so anything placed next to anything else goes in one of the three.

- Stack: one under another.
- Row: side by side, centered vertically.
- Grid: equal columns that wrap into rows.

`gap` is required and is a step of the spacing scale, not a pixel value: `gap={4}` is 16px,
`gap={1.5}` is 6px. Foundations / Scale lists the steps.

`align="start"` on a Stack keeps each child at its own width, for a column that ends in a button or
a link. On a Row, `align` picks how children of different heights line up and `wrap` lets them go
onto another line. On a Grid, `align="start"` keeps each cell at its own height.

A wrapper that only stacks, lines up or spaces its children is one of the three, never a class in a
component's style file.

Each renders a `div`. Pass `render` for another element:

```tsx
<Stack gap={2} render={<ul />}>
```
