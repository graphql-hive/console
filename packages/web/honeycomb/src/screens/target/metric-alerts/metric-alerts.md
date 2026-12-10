The Metric Alerts pages of a target, on `PageWide`. History is every change of state: a chart of
what fired by severity over the table of changes. Rules is every alert with its state now and its
last 7 days as an `AlertStateBar`. Alert is one rule, with the 301 aside: its state over the range,
the number it watches against its threshold, and its incidents.

## Try

- On History, filter by Severity and Type and press Load more.
- On Rules, set `state` to `limit reached` and `view only`, then hover New alert for the reason.
- On Alert, turn Checking off and on, press Delete alert, and set `kind` to `percent change`.
- Set `state` to see the empty pages, loading and a failed load with Retry.

## Stand-ins

- Couldn't load and no access aren't drawn: each block shows its own error, and no access names the
  permission.
- The range changes nothing: the fixtures hold one week.
- The chart's own tip stands in for Figma's hover, which also names the alert's state at that time.
- Delete alert's confirmation and the toasts for pausing aren't drawn.
- Only the twelve changes Figma draws are its own. The values of eight of them and every older
  change are invented.
