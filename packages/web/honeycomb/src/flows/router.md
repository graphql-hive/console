The shell as a layout route and every organization screen as a leaf route, on TanStack Router, with
layout routes for a project's and a target's screens, and Profile settings and Manage instance as
routes outside the shell. Nothing here is a new component: the layout route renders `FixtureShell`
around the Outlet, and each leaf is an existing screen. The screens ask nectar for the organization,
project and target the shell is in, so what one page changes the next page shows, and it is still
there after a reload until `reset` is flipped. It shows what the `Shell` split is for, and it is
where a new screen's route goes when the screen is built.

Foundry has the address bar, so this router keeps its history in memory. The bar at the top shows
where it is and has its own Back and Forward; the browser's buttons don't move it, and the address
can't be linked to. `startAt` sets the address it opens on.

## Try

- Move around with the Sidebar. The Header and the Sidebar stay as they are; only the page changes.
  Open the Navigator or collapse the Sidebar first to see that they keep their state.
- Open a channel from Notifications › Channels, or a ticket from Support, and come back with the
  link over the title. The row and the back link are the router's links.
- Open a project from Projects. The Sidebar becomes the project's, and Overview, Composition,
  Policy, Access Tokens and Settings each have an address under `/projects/storefront-api`. From
  Composition, the link on a failing target opens the Upgrade report, and the link over its title
  comes back.
- Open a target from the project's Overview, or create one with New target: it lands on the new
  target's Overview with the toast, and the target has no schema yet.
- In a target, open Schema from the Sidebar. The filters, the sort and the rail's view work. A
  type's row, or a pick in the Type filter, opens that type's page at `/schema/<type>`.
- On a type's page, select a field or an argument. The selection is in the address as
  `?selected=fullName` or `?selected=reviews.after`, so Back clears it and the link can be shared.
  Selecting the same row again clears it. A type the schema doesn't have, such as
  `/schema/LegacyUser`, shows Type not found, and Browse all types goes back to the overview.
- On a type's page, press Run on an operation: the result shows under the button after a moment.
  Run… and Try this field open the run sheet. Nothing is sent.
- Switch Reference to SDL in the bar, or follow View in SDL under a type's definition. The SDL view
  is at `/schema/sdl` and arrives scrolled to that type. Select a field's line: the selection is in
  the address as `?selected=User.fullName`, and switching back to Reference opens that type with the
  field selected.
- In a target, open Schema › History from the Sidebar, or follow the link on the Overview's Schema
  history block. A version's row opens its page at `/history/<version>`, and All versions over the
  title comes back.
- On a version's page, switch to Subgraphs and pick a subgraph. The tab and the subgraph are in the
  address as `?tab=subgraphs&subgraph=users`, so the link opens on the same diff. Promote opens the
  command under the action; picking another target rewrites it.
- In a target, open Checks from the Sidebar. All or Failed, the Subgraph filter and Only with
  changes are in the address as `?result=failed&subgraph=reviews&changes=1`. A check's row opens its
  page at `/checks/<id>`, and All checks over the title comes back. Open check on a version and the
  rows of a proposal's Checks tab go to a check too.
- On a check's page, pick a contract in the graph picker and switch tabs. Both are in the address as
  `?graph=public-api&tab=subgraph`. On a failed check, Approve opens its form under the action;
  approving is sent to nectar, so the check stays approved on the list too. Open in Schema under an
  open breaking change goes to that type's page.
- Open Checks › Rules from the Sidebar, or follow Check rules on the list or on a check. It is at
  `/checks/rules`. Project composition, Project policy and Contracts go to those pages, and See
  report opens the Upgrade report.
- In a target, open Schema › Proposals from the Sidebar. A proposal's row opens its page at
  `/proposals/<id>`, and All proposals over the title comes back. An id nectar doesn't know, such as
  `/proposals/9999`, shows Proposal not found.
- On a proposal's page, switch to Schema and pick a subgraph. The tab and the subgraph are in the
  address as `?tab=schema&subgraph=users`. Select a line of the diff: a new comment opens in the
  rail. Approve, and the other steps beside it, open a form under the action; sending it moves the
  proposal on with a toast.
- Propose a change opens the editor at `/proposals/new`. Give it a title and change a schema, and
  Create draft lands on a draft with a toast. Edit on a proposal opens the same editor at
  `/proposals/<id>/edit`; Save and check and Discard both go back to the proposal.
- Schema › Contracts opens the target's contracts at `/contracts`. New contract and a row's Edit
  open the sheet; a row's Delete confirms first. Connect a gateway opens CDN on that contract's
  graph.
- Schema › Notifications lists the channels that hear about schema changes, at `/notifications`. A
  row opens its channel under the organization's Notifications. Choose channels opens the form under
  the action, and its Notification channels link goes to the organization's channels.
- Schema › CDN is at `/cdn`, also from Connect a gateway on the target's Overview. The graph and the
  gateway are in the address as `?graph=public-api&gateway=apollo-router`. Open version goes to the
  live version's page.
- Insights opens the target's traffic at `/insights`, with Operations and Clients beside it at
  `/insights/operations` and `/insights/clients`. The range and the filters are in the address as
  `?from=now-7d&to=now&client=storefront-web`. Pick a range and a client, then move between the
  three pages: both stay. All 21 clients under the Clients block opens the whole list.
- An operation's row opens it at `/insights/operations/<hash>` and a client's name opens it at
  `/insights/clients/storefront-web`. Open an operation from a client's page: the client goes along
  as a filter and the numbers are that client's. Run opens the run sheet, and the caret beside it
  has Copy operation. Back goes to the main page with the range kept.
- Insights › Saved filters is at `/insights/saved-filters`, also from Manage saved filters in the
  Filter menu. A row opens its editor, and View in Insights in its menu opens the main page with
  what that filter narrows to in the address.
- Metric Alerts opens the target's alert history at `/alerts`, with Rules at `/alerts/rules`. The
  history's range, Severity and Type are in the address as `?from=now-7d&to=now&severity=Critical`.
  A row on either page opens its alert at `/alerts/<id>`, under Rules in the Sidebar, with the range
  as `?range=24h`. Delete alert confirms, then lands on Rules with a toast. Checkout in Insights
  opens Insights with that saved filter's parts on.
- Traces opens the target's traces at `/traces`, with the range and every filter in the address, as
  `?from=now-7d&to=now&status=error&min=500`. Traces over 5s on an alert opens it on checkout's
  traces over five seconds, and a cell of the Insights latency heatmap opens it on that cell's day
  and latency range. A row opens its trace at `/traces/<id>`, with the selected span in the address
  as `?span=`. All checkout traces and checkout traces with errors go back to the list with those
  filters on, and Open in Insights opens the operation's page.
- Apps opens the target's app deployments at `/apps`, with Rules at `/apps/rules`. The list's
  filters are in the address as `?app=web-app&status=active&unused=1`. A row opens its deployment at
  `/apps/web-app/4.12.0`, under Apps in the Sidebar, with the operation filters as
  `?field=User.fullName&q=wishlist`. App rules goes to Rules, an open operation's Insights link
  opens that operation's page, and Back goes to the list. On a check, an open breaking change lists
  the app deployments it breaks, and each opens its deployment with that field as the filter.
- A target's Settings is at `/settings`. New access token opens the project's Access tokens, and
  deleting the target lands on the project's Overview with a toast.
- New alert opens the three-step sheet over Alert rules at `/alerts/new`, and Create alert in a
  saved filter's menu opens it with that filter picked, as `?filter=checkout`. Create alert lands on
  the new alert's page with a toast. Edit on an alert opens the same sheet over the alert at
  `/alerts/<id>/edit`. Closing either sheet goes back to the page under it.
- On the project's Settings, delete the project: it lands on Projects with a toast.
- Open another project or target in the Navigator. The address follows it, as
  `/projects/<project>/targets/<target>/overview`, and Back returns to the one before.
- On the dashboard, follow a Needs attention row or a block's footer, or open an entry from the
  bell. Each goes to the page that deals with it, in its own project and target. Those links are
  written as `#/acme/storefront-api/production?section=Checks&page=Checks`, by `addressOf` in
  `fixtures/address.ts`; the frame here reads them and `routeOf` in `router-paths.ts` finds the
  route. A standalone preview leaves them as they are.
- Activity, Access Tokens and the Settings pages are on Page / Article; the rest are on Page / Wide.
  Collapse the Sidebar and move between them: the content moves over on both.
- Set `load` to `slow`. A page arrives as its own loading state, on its page layout, so nothing
  moves when the data lands.
- Set `load` to `fails`. The page shows its couldn't-load state, inside the same shell. A ticket has
  none of its own and shows the page-level one.
- Open the user menu and choose Profile settings. It has no Header or Sidebar, so its route sits
  beside the shell's, not inside it. Close goes back to the page you came from.
- With `admin` on, the user menu has Manage Instance, which opens the same way. With `admin` off the
  row is gone, and setting `startAt` to `/manage-instance` shows Not here.

## What it leaves out

- A row that names something its query doesn't return an id for goes to the page that lists it: a
  failing channel to Channels, a failing check to Checks, a firing alert to the alerts' History.
- The dashboard's chart and Clients blocks link to Insights only when the block has a target.
- Changing organization in the Navigator stays on the page it was on, and a link to a project or
  target the organization doesn't have opens that page's not-found or empty state.
- The filters and the rail's view carry from one type to the next, but start again between the
  Schema overview and a type, since the screen holds them and not the address.
- A proposal made in the editor is a draft with a title and a description and no schema, and saving
  an edit changes nothing: nectar has no answer for either yet.
- Open version on CDN goes to one fixed version, and Checkout in Insights on an alert turns on the
  parts of a drawn saved filter, not the alert's own.
- A state nectar's world doesn't contain is still a Figma frame on drawn data: each screen's own
  preview says which.
- Moving between the organization and a project mounts the shell again, since each scope has its own
  layout route here.
- Scroll restoration is off: turning it on would change scrolling for the whole foundry tab.
