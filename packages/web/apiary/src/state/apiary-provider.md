`ApiaryProvider` makes the store that Apiary's bricks and panes read: the open documents, the
endpoint and schema, runs, collections and permissions. A page can hold more than one, and each is
its own Apiary.

## Which pieces need one

- **No provider:** `Editor`, `CodeView`, `SdlViewer`, `SdlDiff`, `SdlEditor` and `JsonEditor`.
  Everything they show comes in as props, so they go anywhere, such as a schema block on a page.
- **Under a provider:** the bricks and panes, such as `Runner`, `RunResult`, `OperationsList`,
  `SchemaBrowser`, `VariablesEditor`, `DocumentPane` and `ResponsePane`, and what is built from
  them: `LabBar`, `Workspace` and `Lab`.

`Lab` doesn't make a provider of its own. A host may want it to share a store with other pieces, or
place `LabBar` and `Workspace` apart in its own page, as Hive does.

## One provider per job

Put a provider where a job starts, not one per component and not one for a whole app.

- **Lab:** one provider per API being worked on, such as a Hive target.
- **A one-off run:** a run sheet or a Run button gets a short-lived provider seeded with
  `defaults.query`. Running an operation from elsewhere in the host doesn't open a tab in Lab.
- **Two editors:** two providers. What a person types (documents, variables, their own headers) is
  never copied from one to the other. What they have in common, such as the endpoint, the provided
  headers, `labels` and `notify`, is the host passing the same props to both.
- **One Lab in two places:** two providers given the same `store` are one Apiary, with the same
  documents and runs. Use this to show a piece of Lab somewhere else on the page, such as its
  operations beside it.

The first two previews below show the difference.

## Saving is the host's

Apiary stores nothing between visits. For each thing worth keeping, `defaults` takes the value to
start from and `onChange` has a callback with the same name that is called with the new value.

| Name                      | What it holds                                                                     | Where Hive keeps it |
| ------------------------- | --------------------------------------------------------------------------------- | ------------------- |
| `documents`               | The open tabs and which one is on screen, without responses                       | Per target          |
| `recentRuns`              | The last runs: what was sent and how it went                                      | Per target          |
| `environment`             | Env variables as typed                                                            | Per target          |
| `headers`                 | The person's own headers, and the provided ones turned off                        | Per target          |
| `settings`                | Request settings and the two schema panel choices                                 | Per person          |
| `preflightEnabled`        | Whether the script runs                                                           | Per person          |
| `preflightScript`         | The script                                                                        | On the server       |
| `preflightApprovedScript` | The script text the person approved, where `data.preflight.requireApproval` is on | Per target          |

`defaults.documents` goes with `defaults.activeDocumentId`; both come from `onChange.documents`.
Collections are `data.collections`, below, not part of this.

## Collections

The host keeps the collections. `data.collections.list` is what Apiary shows; each `on*` callback
beside it offers one change, and a change the host leaves out is not offered:

| Callback            | What it adds                                             |
| ------------------- | -------------------------------------------------------- |
| `onSave`            | Save, and Save to collection in More                     |
| `onCreate`          | New collection in the save form; answers with the new id |
| `onRenameOperation` | Renaming a saved document's tab renames the operation    |
| `onDeleteOperation` | Delete in a saved document's More, after a confirm       |
| `onRename`          | Rename in a collection heading's menu, edited in place   |
| `onDelete`          | Delete in a collection heading's menu, after a confirm   |

Either of the last two puts a ⋯ button at the end of each collection's heading in the Operations
list, in place of the word "collection" while the heading is hovered or focused. Neither shows when
`permissions.collectionsReadOnly` is set. The delete confirm counts the operations in the
collection, because they go with it.

A collection with `readOnly: true` is not the person's to change, such as one that comes from a
server's config. It has no ⋯ button and no Delete on its operations, it is not offered where a
document is saved, and its operations open as copies that are saved nowhere.

Apiary keeps no copy of the list: after a change, pass the new `list`. A callback may return a
promise; Apiary waits for it, and a rejection is a toast that changes nothing. A document saved to
an operation or collection that is deleted stays open, saved nowhere.

```tsx
const key = `lab:${targetId}`
;<ApiaryProvider
  key={key}
  defaults={{ headers: parseSavedHeaders(read(`${key}:headers`)) }}
  onChange={{ headers: saved => write(`${key}:headers`, saved) }}
/>
```

- **Defaults are read once.** Load what comes from a server before the provider mounts, and give the
  provider a `key` when the thing it is for changes, as above.
- **Callbacks are called on every change**, a keystroke included. Wait for a pause before writing to
  a server. They need not be stable; the latest ones are used.
- **Check what was stored.** `parseSavedDocuments`, `parseSavedRecentRuns`, `parseSavedHeaders` and
  `parseSavedSettings` take a parsed value and drop whatever does not fit, so a value from an older
  release or one edited by hand cannot break the start.
- **A header's value is saved as typed.** Write `Bearer {{token}}` and keep the token in an env
  variable or have the preflight script set it, so the header that is stored holds no secret.

## Headers

Headers come in three groups, shown in this order:

- **This document** holds the document's own headers. They are part of the document, so they are
  kept in `onChange.documents` and saved to a collection with it.
- **All documents** holds the person's own headers for every document, kept in `onChange.headers`.
- **Headers provided for you** are `connection.headers`. A person can turn one off and cannot edit
  or remove it.

The first two can be edited, removed and turned off. A header that is off is kept and not sent. A
header that is on is sent in place of one with the same name in a group under it, which is struck
through; names ignore case. Headers a preflight script sets go over all three.

A document's extensions are JSON5, like its variables, and are sent as the request's `extensions`.
They are kept and saved with the document too.

## The preflight sandbox

A preflight script runs in a worker inside an `<iframe sandbox="allow-scripts">`, so on an opaque
origin: it cannot read the page's storage, and its own `fetch` calls go out as `Origin: null`
without the person's session. A server the script calls has to allow the `null` origin, or the
script cannot read the response. The request the Lab sends afterwards comes from the page as before.

A page with a Content-Security-Policy has to allow the sandbox:

- `script-src`: `'unsafe-eval'` and the SHA-256 hash of the exported `PREFLIGHT_SANDBOX_BOOTSTRAP`
- `worker-src`: `data:`

The bootstrap is the same text as the one `@graphql-hive/laboratory` exports, so a policy that
allows one allows both.

## In a host app

Most of what a host passes is the same everywhere: `notify` with its own toasts, so the page has one
stack of them, its `labels`, and the headers its endpoint needs. Wrap `ApiaryProvider` once in the
host with those filled in, and have each place pass only its own connection, defaults and data.

## Colors

Apiary draws every color from the design tokens' CSS variables (`--hc-*`), which the host loads with
`@graphql-hive/design-tokens/tokens.css`. Two things change them:

- `data-theme="dark"` or `"light"` on an element above Apiary. Put it on `<html>`: dropdowns and
  dialogs are drawn at the end of the page, outside any wrapper.
- A variable set to another value. Set it on `[data-apiary]`, which every Apiary root carries,
  dropdowns and dialogs included. A variable set on a wrapper reaches the page's own pieces only.

```css
[data-apiary] {
  --hc-fill-primary: #2563eb;
}
```

Which variables are safe to rely on is not decided yet.

## Trying the options

Bricks / Lab's Playground has a control for each provider option. `defaults` and `setup` are read
once, so it starts over on every change; `connection`, `data`, `labels` and `onChange` follow
changes as they happen. The named previews under it are the cases worth keeping an eye on.
