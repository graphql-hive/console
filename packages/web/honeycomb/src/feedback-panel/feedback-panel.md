The panel the megaphone opens, left of the bell in the Header, and the form inside it.
`FeedbackForm` is the form on its own; `FeedbackPanel` puts it under a title in a panel.

Neither sends anything. The host gets `onSend` with the kind, the message and what to send along,
and sets `status` as sending goes: `sending`, then `sent` or `error`.

## What it shows

- A prompt, the kind (Idea / Problem / Praise), the message, one checkbox and Send feedback.
- Send feedback is off until there is a message.
- On Hive Cloud the checkbox is "Include the page you're on", and the form says where replies go:
  the person's account email, passed as `replyTo`.
- `sending`: the button reads Sending… and nothing can be changed.
- `sent`: a thank-you and Send more, which starts a new, empty message.
- `error`: the text is kept, the message says so, and the button reads Try again.

## Open as a GitHub issue

- With `publicIssueHref`, the form ends with "Prefer it public?" and Open as a GitHub issue. The
  link opens GitHub's new-issue page prefilled with the kind and the message, so the person posts
  under their own account and sees what goes public.
- It is for Idea and Problem only. Praise hides it.
- The host builds the address from the kind and the message. The page the person is on stays out
  of it: its URL carries organization, project and target slugs, and the repository is public.
- Sending privately is unchanged, and issues are not created automatically.
- It works self-hosted. `offline` keeps its own link to GitHub issues.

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
