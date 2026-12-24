Switches which view is shown. To set a value or filter one list, use SegmentedControl instead, even
though the `track` variant looks the same.

## Tabs

Pass the tabs as `tabs`, in order. Each entry has its `value`, its `label` and the `content` it
shows.

```tsx
<Tabs
  aria-label="Insights"
  defaultValue="operations"
  tabs={[
    { value: 'operations', label: 'Operations', content: <Operations /> },
    { value: 'clients', label: 'Clients', count: 12, content: <Clients /> }
  ]}
/>
```

Give `aria-label` when no visible heading names the set of tabs.

## Tabs that are routes

When each tab is its own page, leave `content` out and give the entry an `href`, with the router's
link as `render`. Set `value` from the route, and render the page under the tabs yourself.

```tsx
<Tabs
  value="checks"
  tabs={[
    { value: 'checks', label: 'Checks', href: checksHref, render: <RouterLink to="/checks" /> },
    { value: 'rules', label: 'Rules', href: rulesHref, render: <RouterLink to="/rules" /> }
  ]}
/>
```

## Variants

- `underline` sits on a divider across the page. It has one size.
- `track` is the segmented look. `size="sm"` is for filters and rows of page controls.
- `document` is one tab per open document (an operation in Lab), on a strip joined to the surface
  under it. Use `underline` for views of one thing.
- `icon` shows every tab as an icon and only the active tab adds its label, so five or six views fit
  in a narrow pane. Every entry needs an `icon`; an inactive tab shows its label as a tooltip.

## Document tabs

Each entry can take `close` (an x on the active tab and on hover) and `unsaved` (a dot after the
label). `close.confirm` makes the x ask under the tab first, for a tab with unsaved changes: a
title, a line of body, and Cancel, Discard and an optional save button. Discard calls the close's
`onClick`; the save button's own `onClick` saves and closes. Delete or Backspace on a focused tab
closes it the same way. `add` puts a plus at the strip's end. `all` takes every document as menu
rows and shows a button for them only when the tabs do not fit; the strip then scrolls and fades at
its end. `rename` lets a tab be renamed in place: a double click or F2 swaps the label for a small
field, Enter or leaving the field keeps the name, and Escape gives it up. `onRename` gets an empty
string when the name was cleared, so the owner can fall back to its own default. `picker` puts a
button before the tabs that says its `label`, such as "Operations", and opens `content` in a
popover: a way to find another document. The label stays the same whichever document is open. Use it
where nothing else on the screen lists them.

```tsx
<Tabs
  variant="document"
  aria-label="Open operations"
  value={active}
  onValueChange={setActive}
  add={{ label: 'New operation', onClick: addOperation }}
  all={{ label: 'All operations', items: operationRows }}
  tabs={[
    {
      value: 'productPage',
      label: 'productPage',
      close: { label: 'Close productPage', onClick: closeProductPage },
      content: <Operation />
    },
    { value: 'checkout', label: 'checkout', unsaved: { label: 'Unsaved changes' } }
  ]}
/>
```
