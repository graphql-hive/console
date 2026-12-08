The bar across the top of every page. It only lays things out: each control is passed in, already
wrapped in the menu or panel it opens, so the header never needs to know what opens what.

## What goes where

- `context`: a `ContextButton`, which names the place and opens the Navigator.
- `pins`: the Pins button, a ghost `sm` icon-only `Button`, right beside the context.
- `search`: a `SearchTrigger`. The header holds it at 360px and lets it give way when the bar runs
  out of room.
- children, at the end and in this order: Feedback, the activity bell, the account avatar.

The logo is a link home. Pass the router's link through `homeRender`.

## The buttons at the end

Feedback and the bell are ghost `sm` icon-only Buttons. The avatar is an `AvatarButton` and opens
the `UserMenu`.

Set `dot` on the bell's Button to mark unseen entries that need attention. Opening the panel clears
it.

Menus and panels open 4px under the bar, not under their trigger. Pass `headerOffset.sm` (the 28px
buttons and the avatar) or `headerOffset.md` (the ContextButton) as their `sideOffset`.

A button stays in its open look while what it opened is showing. Base UI sets that through
`aria-expanded` when the button is the trigger of a `Menu` or `Popover`.
