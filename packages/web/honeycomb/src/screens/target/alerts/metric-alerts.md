The Metric Alerts pages of a target, on `PageWide`. History is every change of state: a chart of
what fired by severity over the table of changes. Rules is every alert with its state now and its
last 7 days as an `AlertStateBar`. Alert is one rule, with the 301 aside: its state over the range,
the number it watches against its threshold, and its incidents. New alert and Edit are a three-step
540 Sheet over Rules and over an alert (`AlertForm` in `components/forms/`, held by
`alert-sheet.tsx`): Condition with the number it would watch, Channels with the message a channel
would get, then Name and review.

## Try

- On History, filter by Severity and Type and press Load more.
- On Rules, set `state` to `limit reached` and `view only`, then hover New alert for the reason.
- On Alert, turn Checking off and on, press Delete in the toolbar, and set `kind` to
  `percent change`.
- Press New alert on Rules, or Edit on Alert, for the three-step sheet (`sheet` and `editing` open
  on it). Change the metric, the filter and the value: the chart's threshold, the suggested name and
  the message on the next step follow. Type a name and it stops following.
- Pick Falls by and type 120 for the value error (a rise can be over 100%). Under Over, the windows
  that need more history than is kept are off, with the reason. Next is off while there is an error.
- Set `state` to `save fails` and press Create alert, and set `mode` to `edit`.
- Set `state` to see the empty pages, loading and a failed load with Retry.

## Stand-ins

- Couldn't load and no access aren't drawn: each block shows its own error, and no access names the
  permission.
- The pages show the target's rules and state log from nectar. A state the target doesn't have, such
  as `all normal`, `limit reached` or a firing rule when none fires, is Figma's frame.
- The chart's own tip stands in for Figma's hover, which also names the alert's state at that time.
- Delete's confirmation and the toasts for pausing aren't drawn.
- In the sheet, loading, the busy buttons, the toasts, "Enter a number." and the review rows'
  wording aren't drawn. An error rate has no chart of its own and shows requests and failed.
- Message preview shows one message per kind of channel the alert is sent to (Slack, Teams, Discord,
  Webhook), in the wording the senders use today
  (`services/workflows/src/lib/metric-alert-notifier.ts`) and each app's layout on our tokens. The
  sender's name, the APP tag and the time are stand-ins. The Webhook payload has zeros for its
  numbers, as in today's app, and Copy JSON Schema copies the payload's schema. The Teams channel in
  the fixtures is not in Figma's list.
- The sheet's range changes nothing, the menus' options past the drawn values come from today's app,
  and the message's number is the value plus 8%.
