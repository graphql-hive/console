The `Shell` and the page layouts. The `Shell` is the window: it places the `Header` and the
`Sidebar` and holds one page layout. A page layout places the `PageToolbar`, the head, the bar and
the blocks, so a screen only fills the slots. Every screen sits on one of these.

## In a router

A layout route renders the `Shell` around its Outlet, once, for every organization, project and
target page. A leaf route renders one page layout. The Header and the Sidebar then stay mounted
while pages change, and the Sidebar's items follow the route.

```tsx
// the signed-in layout route
<Shell header={<Header … />} sidebar={<Sidebar … />}>
  <Outlet />
</Shell>

// a leaf route
<PageWide toolbar={<PageToolbar … />} head={<PageHead … />} scrollId="page">
  …
</PageWide>
```

- A route's pending and error components render the same page layout as the page, with its blocks in
  their loading or couldn't-load state. The Shell reads which layout is inside it (`PageArticle`
  keeps the Sidebar's room, `PageFull` sits closer to the Sidebar), so a route that renders none
  while it loads would move the page when it arrives.
- While a route is pending, React keeps the page before it in the document, hidden. The Shell
  ignores a hidden page layout, so the page that is loading decides the Sidebar's room.
- Render the page layout as the route's own root. The Shell reads the layout from that element.
- `scrollId` names the page's scroller for TanStack Router's scroll restoration: it is written as
  `data-scroll-restoration-id` on the element that scrolls. `PageFull` doesn't scroll and has none.
- `PageFocus`, `PageEntry`, and `PageArticle` or `PageWide` with `close` draw the whole window
  themselves. Their routes sit outside the Shell.

## Which one

- `PageWide` is one column as wide as the window allows: tables, Insights, dashboards.
- `PageArticle` is a 760px reading column with `MarginNote`s in a 264px column beside it: overviews
  and first-day pages.
- `PageRail` has a 272px rail beside the content: the schema's type index, the contents of a long
  report.

## What they share

- The Header and the Sidebar stay put. Only the page scrolls.
- The toolbar stays at the top right, 8px under the Header, while the page scrolls beneath it.
- `head` takes the Page head and `bar` takes controls for the whole page. Blocks in the content are
  48px apart, and the page ends with 80px of room.
- In `PageRail` the rail stays in view while the content scrolls. A rail taller than the window
  scrolls on its own.
- In `PageArticle` the content keeps its place when the Sidebar collapses. In the other two it grows
  into the room.

## Wide and narrow windows

- In a wide window `PageWide` and `PageRail` fill it. `PageArticle` keeps its 760px column, and the
  notes stay 156px beside it.
- In a narrow window the columns stack: the notes go under the reading column, and the rail goes
  above the content, where it scrolls away with the page.

## A page with no Sidebar

A member who is in no organization has a Header and nothing to put in the Sidebar. Leave `sidebar`
out of the `Shell` and the page keeps the Sidebar's room, so its content starts where it does on
every other page.

## A page outside any organization

Profile settings and pages like it have no Header or Sidebar. Pass `close` (the button's `label` and
an `onClick`) to `PageArticle`, leave `toolbar` out and render it outside the `Shell`: the column is
centered, a close button takes the toolbar's place, and <kbd>esc</kbd> closes too, unless a menu or
a dialog is open. The host decides where closing goes, which is back to where the person came from.
`PageWide` takes `close` the same way, for a page of tables and charts such as Manage instance; its
column stays as wide as the window.

## A page that doesn't scroll

`PageFull` fills the window: the Laboratory, a schema explorer, a trace. `bar` sits in the same row
as the toolbar, and the content takes the rest of the window. What goes in the content scrolls on
its own; panes side by side are 8px apart.

## Before a person is inside an organization

- `PageEntry` is for sign in, sign up and invitations. With `chrome="brand"` the person is signed
  out and a brand panel sits beside a centered 400px column; the panel hides in a window under
  1024px. With `chrome="header"` the person is signed in, so the `Header` sits on top with no
  Sidebar.
- `PageFocus` is for one task with nothing else around it: create an organization, join one, accept
  a transfer. It has the logo, an optional `back` link, the signed-in `account` with its way out,
  and a centered 480px column.

Both scroll when the window is shorter than the content. The result of an action is a Toast, as
everywhere else.
