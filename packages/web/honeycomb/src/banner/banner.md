A message across the top of the content it is about.

## When to use it

A banner is for a standing state of the page that lasts until it is resolved: a failed check, a
deprecated field still in use. The result of an action, success or failure, is a toast, never a
banner that pushes the page down. Honeycomb has no Toast yet.

## Writing one

`lead` is the first few words, set bold: what happened. The children are the rest of the sentence.

```tsx
<Banner tone="warning" lead="Product.legacyId is deprecated">
  and 4 clients still request it.
</Banner>
```

- `link` takes a trailing `<Link kind="inline">`, and `action` a trailing `<Button size="sm">`.
- `onDismiss` shows the dismiss control.

## Tones

`info`, `warning`, `danger` and `success`. A `danger` banner is announced by a screen reader at
once; the others wait until it is idle.
