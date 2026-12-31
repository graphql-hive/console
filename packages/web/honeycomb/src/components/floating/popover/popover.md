Content that floats beside the element that opened it, and closes on Escape or a click outside. For
a list of actions use Menu; for a few words about a control use Tooltip.

## Kinds

- `menu` has an edge and padding, for a short list or form.
- `panel` has neither, for content that brings its own layout.

## Rules

- `label` is required. It says what the popover is, for assistive technology.
- The trigger must take a ref and spread its props. Button does.
