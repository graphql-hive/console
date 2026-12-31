One option out of a few, in a track. Use it to set a value or filter one list. To switch which view
is shown, use Tabs with `variant="track"`, which looks the same and is announced as tabs. A view
switch in a pane's head or a toolbar, where the views don't sit right under it, or one with
icon-only segments, stays a SegmentedControl: Tabs lays its panels out right under the list and has
no icon-only tabs.

## Rules

- One segment is always selected. Pressing the selected segment again does nothing.
- `aria-label` is required, and names the group: "Time range".
- `size="sm"` is for filters and rows of page controls.
- `iconOnly` shows the icon alone. The `label` still names the segment for assistive technology.
- An icon-only segment whose label needs a word of explanation gets a `description`: one line under
  the label in its tooltip, also announced as the segment's description.

```tsx
<SegmentedControl
  aria-label="Time range"
  size="sm"
  value={range}
  onValueChange={setRange}
  options={[
    { value: '1h', label: '1h' },
    { value: '7d', label: '7d' }
  ]}
/>
```
