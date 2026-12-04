Children one under another, each filling the width.

## The layout primitives

Stack, Row and Grid set the space between components. A component's own styles don't set outer
margins, so anything placed next to anything else goes in one of the three.

- Stack: one under another.
- Row: side by side, centered vertically.
- Grid: equal columns that wrap into rows.

`gap` is required and is a step of the spacing scale, not a pixel value: `gap={4}` is 16px,
`gap={1.5}` is 6px. Foundations / Scale lists the steps.

Each renders a `div`. Pass `render` for another element:

```tsx
<Stack gap={2} render={<ul />}>
```
