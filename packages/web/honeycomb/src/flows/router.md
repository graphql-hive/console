The shell as a layout route and every organization screen as a leaf route, on TanStack Router, with
Profile settings and Manage instance as routes outside the shell. Nothing here is a new component:
the layout route renders `FixtureShell` around the Outlet, and each leaf is an existing screen. It
shows what the `Shell` split is for, and it is where a new screen's route goes when the screen is
built.

Foundry has the address bar, so this router keeps its history in memory. The bar at the top shows
where it is and has its own Back and Forward; the browser's buttons don't move it, and the address
can't be linked to. `startAt` sets the address it opens on.

## Try

- Move around with the Sidebar. The Header and the Sidebar stay as they are; only the page changes.
  Open the Navigator or collapse the Sidebar first to see that they keep their state.
- Open a channel from Notifications › Channels, or a ticket from Support, and come back with the
  link over the title. The row and the back link are the router's links.
- Activity, Access Tokens and the Settings pages are on Page / Article; the rest are on Page / Wide.
  Collapse the Sidebar and move between them: the content moves over on both.
- Set `load` to `slow`. A page arrives as its own loading state, on its page layout, so nothing
  moves when the data lands.
- Set `load` to `fails`. The page shows its couldn't-load state, inside the same shell. A ticket has
  none of its own and shows the page-level one.
- Open the user menu and choose Profile settings. It has no Header or Sidebar, so its route sits
  beside the shell's, not inside it. Close goes back to the page you came from.
- Set `startAt` to `/manage-instance`. With `admin` off, the same address shows Not here, as it does
  for anyone who isn't an instance admin.

## What it leaves out

- The fixtures hold one channel and one ticket, so every row opens the same one. The failing channel
  opens as failing and the others as healthy.
- The Navigator still moves between projects and targets on fixture state, not routes.
- The user menu has no Manage Instance row yet, so that page is only reached by `startAt`.
- Scroll restoration is off: turning it on would change scrolling for the whole foundry tab.
