A target's Settings, on `PageArticle`: the slug, the legacy registry tokens the target still has,
and Delete target.

## Try

- Change the slug and press Save. Save `staging` to see the slug turned down.
- Press Revoke on a token: it asks first, then the row goes. Revoke both and the block goes too.
- Press Delete target and type `production`: the button turns on.
- Set `state` to `no legacy tokens`, `view only`, `loading`, `couldn’t load` and `not found`.

## Stand-ins

- Saving the slug, a slug that is taken, the saved toast and the Delete button's busy moment aren't
  drawn. They follow project Settings.
- Revoke has no confirmation in Figma. It asks in a dialog, then shows a toast.
- The Delete dialog is the default dialog width, as on project Settings. Figma draws it 460 wide.
- New access token goes to the project's Access tokens page, which can't start on this target.
