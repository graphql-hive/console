The floating toolbar at the top right of every page. It holds Pin page and Copy link, and then the
page's own actions.

## Pin and Copy link

- `pin` takes the `PinButton` props. Leave it out on a page that can't be pinned.
- `onCopyLink` adds Copy link. After a click the icon turns into a check and the tooltip reads "Link
  copied" for two seconds. The host does the copying.

## The page's actions

One page has one of these three, after a separator:

- `action` is the page's main action, such as New project on the organization dashboard. It is
  always a soft `sm` Button.
- `action` with `split` is for a main action with siblings, such as a proposal's stage steps: the
  label is the step forward and the caret opens the others.
- `menuAction` is a Dropdown button in the action's place, for a page with several steps and no main
  one.

## A form under the action

`action` with `form` in place of `onClick` is for a short form, such as Create target or Create
project. The form drops down 8px under the toolbar with right edges aligned, 420 wide, with no
scrim, and the action stays pressed while it shows. The focus moves to the form's first field, and
back to the action when the form closes. The action, <kbd>esc</kbd> and a click outside all ask to
close it through `form.onOpenChange`; the host also closes it once the form is sent, and decides
whether typed values are kept. Put a `Form` with its own title and actions in `form.content`. A
complicated form goes in a `Sheet` instead.

`secondaryAction` puts a ghost `sm` Button before the main action, such as Edit layout. It only
shows together with `action`.

The toolbar picks the button types and sizes, so a page can't change them. Pass labels, icons and
handlers.

## A mode's actions

`modeActions` is for a mode the page is in, such as Edit layout on the dashboard: Undo, Reset to
default, Add block and Done. While it is given, its buttons take the place of the page's actions.
The one set closes as the other opens, and when the focus was on the toolbar it moves with them: to
the mode's last button going in and to the page's first button coming out, so Enter on Edit layout
lands on Done and Enter on Done lands back on Edit layout. Put the action that ends the mode last.
Each entry is a ghost `sm` Button unless it says `secondary` or `soft`; `soft` is for the one that
ends the mode. Pass `undefined` to leave the mode.

## Where it goes

At the end of a row 8px under the Header and 40px from the page's edge. The page layouts place it;
the toolbar has no position of its own.

## Wording

The component holds no wording of its own. `labels` (`PageToolbarLabels`) names the toolbar and Copy
link. The pin button's wording goes in `pin.labels`.
