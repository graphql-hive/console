Switches which view is shown. To set a value or filter one list, use SegmentedControl instead, even
though the `track` variant looks the same.

## Parts

`Tabs` holds a `TabList` and one `TabPanel` for each `Tab`. A tab and its panel share a `value`.

```tsx
<Tabs defaultValue="operations">
  <TabList aria-label="Insights">
    <Tab value="operations">Operations</Tab>
    <Tab value="clients" count={12}>
      Clients
    </Tab>
  </TabList>
  <TabPanel value="operations">...</TabPanel>
  <TabPanel value="clients">...</TabPanel>
</Tabs>
```

Give `TabList` an `aria-label` when no visible heading names the set of tabs.

## Variants

- `underline` sits on a divider across the page. It has one size.
- `track` is the segmented look. `size="sm"` is for filters and rows of page controls.
