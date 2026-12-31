A message across the top of the content it is about.

## When to use it

A banner is for a standing state of the page that lasts until it is resolved: a failed check, a
deprecated field still in use. The result of an action, success or failure, is a toast, never a
banner that pushes the page down.

## Writing one

`lead` is the first few words, set bold: what happened. The children are the rest of the sentence.

```tsx
<Banner tone="warning" lead="Product.legacyId is deprecated">
  and 4 clients still request it.
</Banner>
```

- `link` is a trailing link, as `{ label, href }`, and `action` a trailing small button, as
  `{ label, onClick }`.
- `dismiss` shows the dismiss control. It takes the control's `label` and an `onClick`.

## Tones

`info`, `warning`, `danger` and `success`. A `danger` banner is announced by a screen reader at
once; the others wait until it is idle.
