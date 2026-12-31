A dialog in the middle of the window, over the scrim: 420px wide, a title in the voice face, a
sentence or two, and the buttons at the end.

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

## A form

Pass a `Form` as `content`, with its fields and its own `actions`, and leave the Dialog's `actions`
out. The Dialog keeps the title and the sentence; the Form gets no title of its own. Focus starts in
the first field, <kbd>↵</kbd> in a field submits, and a failed request shows as the Form's `error`
over the fields.

## `alert`

Turn it on for a confirmation that has to be answered: a click on the scrim no longer closes it.
<kbd>esc</kbd> and Cancel still do.

## ConfirmDialog

For the usual yes-or-no before something is taken away, use `ConfirmDialog`: it is this Dialog with
`alert` on, Cancel, and one `danger` button, so each confirmation passes only its words and two
handlers.
