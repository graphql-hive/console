The panel the megaphone opens, left of the bell in the Header, and the form inside it.
`FeedbackForm` is the form on its own; `FeedbackPanel` puts it under a title in a panel.

Neither sends anything. The host gets `onSend` with the kind, the message and what to send along,
and sets `status` as sending goes: `sending`, then `sent` or `error`.

## What it shows

From the handoff doc and the Figma component:

- A prompt, the kind (Idea / Problem / Praise), the message, one checkbox and Send feedback.
- Send feedback is off until there is a message.
- On Hive Cloud the checkbox is "Include the page you're on", and the form says where replies go:
  the person's account email, passed as `replyTo`.
- `sending`: the button reads Sending… and nothing can be changed.
- `sent`: a thank-you and Send more, which starts a new, empty message.
- `error`: the text is kept, the message says so, and the button reads Try again.

## Self-hosted

- `selfHosted` adds an optional email, since there is no account to reply to, swaps the checkbox for
  "Include your Hive version", and adds a note that nothing else leaves the instance.
- `offline` is an instance that can't reach The Guild. There is no form, only the way to GitHub
  issues.

## Behavior

- Opening the panel puts focus in the message.
- <kbd>⌘</kbd> <kbd>↵</kbd> in the message sends it.
- Closing the panel keeps a draft. Reopen it and the text is still there.
- When `sent`, set `status` back to `idle` as the panel closes, so it opens on the form next time.

## In the Header

Pass `headerOffset.sm` as `sideOffset`, so the panel opens 4px under the bar, and an `alignOffset`
that puts its end at the end of the header.
