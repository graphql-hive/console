A dialog in the middle of the window, over the scrim. It is Figma's `Floating` with `kind = dialog`:
420px wide, a title in the voice face, a sentence or two, and the buttons at the end.

## Use it for

- A confirmation: say what happens in the title and what can't be undone in the body.
- A short form that has to be finished or cancelled before going on.

Anything the person should keep reading the page beside belongs in a Popover or the Side panel
instead.

## Buttons

- Cancel comes first and is `secondary`. Then one `primary`, or `danger` when the action destroys
  something.
- Name the button after what it does ("Delete group"), not "OK" or "Confirm".
- Focus starts on the first button, so <kbd>↵</kbd> on a destructive confirmation cancels.

## `alert`

Turn it on for a confirmation that has to be answered: a click on the scrim no longer closes it.
<kbd>esc</kbd> and Cancel still do.
