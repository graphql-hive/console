The Metric Alerts pages of a target, on `PageWide`. History is every change of state: a chart of
what fired by severity over the table of changes. Rules is every alert with its state now and its
last 7 days as an `AlertStateBar`. Alert is one rule, with the 301 aside: its state over the range,
the number it watches against its threshold, and its incidents. AlertForm is New alert and Edit: the
form on the left and, in a half-width aside that stays in view, the number it would watch and the
message a channel would get.

## Try

- On History, filter by Severity and Type and press Load more.
- On Rules, set `state` to `limit reached` and `view only`, then hover New alert for the reason.
- On Alert, turn Checking off and on, press Delete alert, and set `kind` to `percent change`.
- On AlertForm, change the metric, the filter and the value: the chart's threshold, the suggested
  name and the message follow. Type a name and it stops following.
- Pick Rises by and type 120, then pick 7 days under Over, for the two errors. Create alert is off
  until both are gone.
- Set `state` to `save fails` and press Create alert, and set `mode` to `edit`.
- Set `state` to see the empty pages, loading and a failed load with Retry.

## Stand-ins

- Couldn't load and no access aren't drawn: each block shows its own error, and no access names the
  permission.
- The range changes nothing: the fixtures hold one week.
- The chart's own tip stands in for Figma's hover, which also names the alert's state at that time.
- Delete alert's confirmation and the toasts for pausing aren't drawn.
- On the form, loading, couldn't load, no access, the busy buttons, the toasts and "Enter a number."
  aren't drawn. An error rate has no chart of its own and shows requests and failed.
- What they'll get shows one message per kind of channel the alert is sent to (Slack, Teams,
  Discord, Webhook), in the wording the senders use today
  (`services/workflows/src/lib/metric-alert-notifier.ts`) and each app's layout on our tokens. The
  sender's name, the APP tag and the time are stand-ins. The Webhook payload has zeros for its
  numbers, as in today's app, and Copy JSON Schema copies the payload's schema. The Teams channel in
  the fixtures is not in Figma's list.
- The form's range changes nothing, the menus' options past the drawn values come from today's app,
  and the message's number is the value plus 8%.
- Only the twelve changes Figma draws are its own. The values of eight of them and every older
  change are invented.
