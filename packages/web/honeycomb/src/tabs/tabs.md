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
