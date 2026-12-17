The Insights pages of a target, each on `PageWide` with the same Controls row in the bar: the range
and the filters. Overview is two trays of Stats, Requests over time, Latency beside Clients, and the
Operations table. Operations and Clients are the whole lists, and Operation and Client are the pages
their rows open.

The numbers are nectar's for the target the shell is in, for the range and filters in the bar, each
against the period of the same length before it. Saved filters are nectar's too.

## Try

- Flip each chart's switch, sort the table by a heading and press Show more.
- Change the range and the filters in the bar: every number follows. Flows/FilterAReport walks
  through them.
- Open the date menu: ranges past the days the organization's plan keeps are off.
- Save the filters from the bar, pick a saved filter, change it and press Update.
- On Operations, type in Find an operation: the rows narrow by name or hash.
- On Clients, switch to Versions.
- On Operation, change `kind`, press Run and open the caret beside it. Turn `client` on for the page
  as it opens from a client's.
- On Client, press Run on a row and open an operation.
- On SavedFilters, open a row, then its menu: rename one, and delete one. One an alert uses can't be
  deleted.
- Set `state` to see nothing matching the filters, loading and a failed load with Retry.
- Set `viewAs` to a viewer: one who may not share filters sees Saved filters view only.

## Stand-ins

- Loading and couldn't load aren't drawn for Overview, Operations and Clients: each block shows its
  own state. A range the plan doesn't keep shows couldn't load.
- nectar has no subscription operation to open, so `kind` subscription is the drawn one.
- A saved filter that leaves clients or operations out is applied as everything else the range has.
- Nothing is sent when an operation runs. On a client's page every Run opens the run sheet.
- Tell us what you need and Change range go nowhere.
- A saved filter's editor holds placeholder panels, and Save changes only shows a toast.
