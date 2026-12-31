The organization's home page, built from honeycomb components: a `Dashboard` of `Block`s inside
`PageWide`, with the `BlockPicker` and `BlockEditor` in a `Popover`. Nothing here is a new
component. The layout is the viewer's saved layout in nectar, passed to the `Dashboard` as a prop,
and every change to it is sent as a mutation, so it is still there after a reload.

Needs attention, This week, Clients and Members show nectar's answers for the organization the shell
is in. The charts, Usage, Exports and Settings are still fixture data until their own pages move.
`viewAs` answers as another member of acme or northwind; flipping `reset` forgets everything
changed.

## Dashboard

The page as a member finds it. Hovering a block, or moving the focus into it, slides a pencil in at
the end of its head. Outside Edit layout the pencil's menu holds Card style alone, and a change
there is kept at once with nothing to undo. Edit layout in the Page toolbar turns editing on.

## Edit layout

The same page while editing. Each block shows its outline, its corner handle and its pencil, and the
Page toolbar swaps New project for Undo, Reset to default, Add block and Done. Add block is also the
tile after the last block. The gaps between blocks are the same in both modes, so nothing moves when
editing starts or ends.

- While editing, the pencil's menu is the full one. Edit filter and range opens the `BlockEditor`
  beside the block.
- Swap block opens the `BlockPicker`; the new block keeps the place, size and look of the old one.
- Add block puts the new block in a row at the bottom, scrolls to it and moves the focus to its
  handle, so it can be moved straight away.
- Blocks the fixtures have no drawing for say their name.
