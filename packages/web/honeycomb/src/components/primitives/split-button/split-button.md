A Button with a second click target at its end, usually a menu of other ways to do the same thing.
The label is the main action.

It takes what a Button with a label takes, plus `split`. Give `split` its `items`, the same entries
`Menu` takes, to open them in a menu, or an `onClick` for a segment that does something else. The
segment is close to square at both sizes.

```tsx
<SplitButton
  variant="soft"
  split={{ label: 'More ways to publish', items: [{ label: 'Publish to staging' }] }}
  onClick={publish}
>
  Publish
</SplitButton>
```

It is its own component so that a page with only a Button does not load the Menu.
