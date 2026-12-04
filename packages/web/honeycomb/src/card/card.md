A surface for one group of content. Its children are stacked with a 10px gap.

## Variants

- `panel` is raised. The default.
- `tray` is inset.
- `open` has no surface, but keeps a tray's inset so its content lines up with a tray beside it.

`panel` is the one surface that reaches outside its column: it hangs one step into the gutter, so
its content lines up with a tray or open card above or below it. The In One Column preview shows the
three aligned.

Card renders a `div`. Pass `render` for another element, such as `<section />`.
