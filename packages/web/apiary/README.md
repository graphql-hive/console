# `@graphql-hive/apiary`

Apiary is a set of GraphQL building blocks for React.

This page is for someone putting Apiary in an app. To work on Apiary itself, read
[DEVELOPMENT.md](./DEVELOPMENT.md).

## Status

Apiary is not published yet. The package is private and has no build: its two entry points are
TypeScript source with vanilla-extract styles, so for now it only works inside this repo, in a
bundler that has the vanilla-extract plugin.

| Import from                       | What is there                                                                   |
| --------------------------------- | ------------------------------------------------------------------------------- |
| `@graphql-hive/apiary/components` | The pieces: `Lab`, `Runner`, `SdlViewer`, `Editor` and the rest                 |
| `@graphql-hive/apiary/state`      | `ApiaryProvider`, `useAppPick`, `useAppValue`, the types, and the saved parsers |

Import from these two only. Paths inside `src` can change without notice.

## A Lab in a page

```tsx
import '@graphql-hive/design-tokens/tokens.css'
import { Lab } from '@graphql-hive/apiary/components'
import { ApiaryProvider } from '@graphql-hive/apiary/state'

export const Page = () => (
  <div style={{ height: '100vh' }}>
    <ApiaryProvider
      connection={{
        endpoint: 'https://api.example.com/graphql',
        headers: { 'x-client': 'docs' }
      }}
      defaults={{ query: 'query Hello {\n  hello\n}\n' }}
      setup={{ autoConnect: true }}
    >
      <Lab />
    </ApiaryProvider>
  </div>
)
```

- **The host loads the tokens.** Apiary's colors, sizes and type come from
  `@graphql-hive/design-tokens/tokens.css`. The fonts are in `fonts.css` in the same package.
- **`setup.autoConnect`** introspects the endpoint for the schema, through `setup.transport` when
  the host gives one. Leave it out when the host passes `connection.schema`.
- **Some pieces need no provider:** `Editor`, `CodeView`, `SdlViewer`, `SdlDiff`, `SdlEditor` and
  `JsonEditor` take everything as props.

## What Lab takes

Each prop turns on a part, or narrows one to a subset. Left out, a list prop means all of it.

| Prop                    | What it does                                                                   |
| ----------------------- | ------------------------------------------------------------------------------ |
| `mode`                  | Adds the Live and Mock switch                                                  |
| `themes`                | Adds Theme and Appearance to Lab settings, and sets the page's `data-theme`. A list offers only those themes |
| `view`                  | Locks the editor to `panel` or `inline`, and drops the view switch             |
| `settings`              | The settings offered: `credentials`, `timeout`, `get`, `documents`, `subscriptions` |
| `subscriptionProtocols` | The ways subscriptions can travel. With one, Lab settings offers no choice     |
| `panelTabs`             | The side panel's tabs: `schema`, `builder`, `operations`                       |
| `documentSections`      | The document's chips: `variables`, `headers`, `extensions`                     |
| `responseTabs`          | The response's views: `json`, `table`, `events`, `headers`                     |
| `noSchema`              | What the Schema tab, Builder tab and Inline fields say when there is no schema |
| `editorActions`         | The editors' corner buttons: `prettify` (⇧⌘P) and `copy`. Pass `[]` for none   |
| `end`                   | The host's own controls at the end of the bar, in one tray with the gear       |

```tsx
<Lab themes view="panel" panelTabs={['schema', 'operations']} subscriptionProtocols={['ws']} />
```

With no settings and no `themes`, the gear goes. A saved subscription choice the list leaves out
moves to its first protocol. A hidden chip's values are still sent. Query plan and Preflight are not
in `responseTabs`: they follow the host's `data`.

## What the provider takes

| Group        | What it is                                        | When it is read                      |
| ------------ | ------------------------------------------------- | ------------------------------------ |
| `connection` | Where operations go: endpoint, headers, schema    | At the start, then on every change   |
| `defaults`   | Where Apiary starts                               | Once. Later changes are ignored      |
| `onChange`   | Called as what is worth keeping changes           | The latest callbacks, on each change |
| `data`       | What the host knows about the API being worked on | At the start, then on every change   |
| `setup`      | How the store is wired: transport, fetch          | Once                                 |
| `labels`     | Strings over Apiary's English, by section         | At the start, then on every change   |
| `notify`     | The host's own toasts                             | On each message                      |

A provider that leaves the page stops what it has running: a run, a subscription, a preflight
script. A host that makes its own store with `createApiaryStore` calls `store.getState().dispose()`
when it is done with it.

The [Provider page](./src/state/apiary-provider.md) has the detail: how many providers a page needs,
every `defaults` and `onChange` entry, and how headers behave.

## Saving is the host's

Apiary stores nothing between visits. Each `onChange` callback is called with the new value of the
`defaults` entry with the same name; the host saves it where it chooses and passes it back the next
time.

```tsx
import { ApiaryProvider, parseSavedHeaders } from '@graphql-hive/apiary/state'

const key = `lab:${targetId}`

<ApiaryProvider
  key={key}
  defaults={{ headers: parseSavedHeaders(read(`${key}:headers`)) }}
  onChange={{ headers: saved => write(`${key}:headers`, saved) }}
/>
```

Pass what was stored through `parseSavedDocuments`, `parseSavedRecentRuns`, `parseSavedHeaders`,
`parseSavedSettings` or `parseSavedCollections` first. They drop whatever does not fit, so a value from an older release cannot
break the start.

## Headers

- **`connection.headers`** are the headers the host provides. A person can turn one off for a test
  and cannot edit or remove it.
- **Headers for all documents** are the person's own, and are saved through `onChange.headers`
  together with which provided ones are off.
- **A document's own headers** are part of the document, and are saved with it.

A header that is off is not sent. A document's header replaces one for all documents with the same
name, and either replaces a provided one.

## Share links

Apiary writes the link's payload; the host owns the URL. A link carries the query, variables,
extensions and tab title, and the document's own headers only when the host allows it. Never env
variables, the preflight script, headers for all documents or provided headers.

- **Where Lab is the whole page** (a gateway, router or Yoga), put `CopyLinkButton` in Lab's `end`.
  `url` builds the full link from the payload; `headers` adds "Copy link with headers" to it.
- **Where the host has its own Copy link**, call `useShareLink({ url })` inside the provider and
  copy with its `copy()`.
- **Opening a link** is the host's: read the parameter, pass it to `decodeSharedOperation`, give
  what comes back to `store.getState().openOperation`, and clear the parameter. It opens as a new
  document beside the open ones. Anything that is not a link gives `undefined`.

A link over `SHARE_LINK_MAX_LENGTH` (8,000 characters) is not offered, and the button says why.

## Subscriptions

A person picks how subscriptions travel in Lab settings; a host sets the starting choice with
`defaults.settings.subscriptionProtocol`, and limits the choice to what its endpoint speaks with
`<Lab subscriptionProtocols />`.

| Protocol      | Where it goes                                                             |
| ------------- | ------------------------------------------------------------------------- |
| `sse`         | Server-sent events to the endpoint                                        |
| `graphql-sse` | Server-sent events to `connection.subscriptionsEndpoint`, or the endpoint |
| `ws`          | A WebSocket speaking graphql-ws. The default                              |
| `legacy-ws`   | A WebSocket speaking subscriptions-transport-ws                           |

GraphQL Yoga's graphql-sse plugin serves `/graphql/stream`; a host on it sets
`subscriptionsEndpoint` to that address.

## Copy

Every string Apiary shows can be replaced, by section. A string with a value in it is a function.

```tsx
<ApiaryProvider labels={{ documentPane: { run: 'Send', runOperation: name => `Send ${name}` } }} />
```

## Colors

Every Apiary color is one of the tokens' CSS variables (`--hc-*`).

- **Dark and light:** set `data-theme="dark"` or `"light"` on `<html>`. On a wrapper it reaches the
  page's own pieces and not dropdowns or dialogs, which are drawn at the end of the page.
- **Themes:** `<Lab themes />` adds Theme and Appearance to Lab settings and sets `data-theme` on
  `<html>` from them, such as `synthwave-dark`. It is for a page that is all Lab, like the one a
  gateway serves. The choice is saved with the other settings, through `onChange.settings`. Lab
  loads a theme's CSS when it is picked, so the host imports only `tokens.css`. A list offers only
  those themes: `<Lab themes={['hive']} />` has Appearance and no Theme to pick, and a saved theme
  that is not listed moves to the first one given.
- **Other colors:** set a variable on `[data-apiary]`, which every Apiary root carries, dropdowns
  and dialogs included.

```css
[data-apiary] {
  --hc-fill-primary: #2563eb;
}
```

There is no theming API yet, and which variables are safe to rely on is not decided.

## Standalone

For a server that serves Lab as the page at its GraphQL endpoint: GraphQL Yoga, Hive Gateway and
Hive Router. None of them is a React app, so Lab is built into one script and one stylesheet, and a
page renderer puts them in an HTML string. Nothing here is published yet, and no server uses it
other than this package's own dev server.

| Piece                                   | What it is                                                                                          |
| --------------------------------------- | --------------------------------------------------------------------------------------------------- |
| `src/standalone/render-apiary.tsx`      | `renderApiary(element, options)` mounts Lab as the whole page and returns `{ unmount }`             |
| `vite.standalone.config.ts`             | Builds `dist/standalone/apiary.js` (a classic script, global `Apiary`), `apiary.css`, `icons.svg`    |
| `src/standalone/render-apiary-page.ts`  | `renderApiaryPage(opts)` for yoga's `renderGraphiQL`: the three files in one HTML string, in Node    |

```sh
pnpm --filter @graphql-hive/apiary build:standalone
pnpm --filter @graphql-hive/apiary yoga   # Lab at http://localhost:4000/graphql and the other paths
```

The page offers Hive's themes only, with Appearance. The bundle leaves out the other themes' styles
and fonts.

**Options** of `renderApiary`, all JSON:

| Option                              | What it does                                                                               |
| ----------------------------------- | ------------------------------------------------------------------------------------------ |
| `endpoint`, `subscriptionsEndpoint` | Where operations go. The page's own URL without `endpoint`. A relative one is resolved      |
| `settings`                          | Request settings everyone starts at: credentials, timeout, GET for queries, subscriptions  |
| `defaultCollections`                | Collections from the server's config, in the old Laboratory's shape. Shown read-only       |
| `requirePreflightApproval`          | A preflight script runs only once its reader approved its text                             |
| `shareHeaders`                      | Copy link can also carry the document's headers. Off without it                            |

**GraphiQL options** that `renderApiaryPage` maps, which are the ones the old Laboratory honors:

| GraphiQL option                   | Becomes                                                                  |
| --------------------------------- | ------------------------------------------------------------------------ |
| `endpoint`                        | `endpoint`                                                               |
| `credentials`, `useGETForQueries` | `settings`                                                               |
| `timeout` (ms)                    | `settings.timeoutSeconds`, rounded up so it never becomes 0 (no limit)   |
| `subscriptionsProtocol`           | `settings.subscriptionProtocol`                                          |
| `title`                           | The page title. `Hive Laboratory` without it                             |

Left out on purpose: `defaultQuery` (Hive Gateway always sends GraphiQL's welcome comment, and Lab
opens empty), `method`, `headers`, `additionalHeaders`, `logo`, `favicon` and the GraphiQL-only
flags.

**What is kept**, in the browser's `localStorage` under `apiary:<page path>:`, so two endpoints on
one origin share nothing: `documents`, `recentRuns`, `environment`, `headers`, `preflightScript`,
`preflightEnabled`, `preflightApprovedScript`, `settings` and `collections`.

- `settings` holds only what a person changed, so a change to the server's config still reaches
  every setting they left alone.
- What is read back goes through the `parseSaved*` functions. Bad JSON, a wrong type or blocked
  storage counts as nothing saved.
- The view and the side panel's tab are not kept.

**Collections.** The server's come first and are read-only: a lock after the name says so, there is no Rename or Delete, operations open as
copies, and nothing is saved into them. A person's own are kept in the browser and can be changed.
A saved collection with the same id as a config one is dropped.

**Share links** are `#share=<payload>` on the page URL. A hash never reaches the server, so a link
with headers stays out of access logs. The page opens the link once and takes it out of the
address. Copy link is left out on a page served over plain HTTP, which has no clipboard.

**Not there**, on purpose: an endpoint field, the old Laboratory's saved data and share links,
history beyond the recent runs, and the introspection method setting. The schema is fetched once,
so a reload of the page fetches it again.

A preflight script runs in the sandbox described under "The preflight sandbox" in
`src/state/apiary-provider.md`; a server that sends a Content-Security-Policy allows it as that page
says.

## What is tested

What this page says is checked by these specs, so a change that breaks a host fails one of them.

| Spec                                                           | What it holds                                                                                                                                                |
| -------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `src/external-usage.spec.tsx`                                  | A host using only the two entry points: mount `Lab`, run, turn a provided header off, save and start again from what was saved, relabel                      |
| `src/external-usage.types.ts`                                  | The public types are exported and each provider group has its keys. Checked by `typecheck`                                                                   |
| `src/components/index.spec.ts`                                 | The names each entry point exports                                                                                                                           |
| `src/components/bricks/lab/lab.spec.tsx` | Each prop in "What Lab takes" |
| `src/state/apiary-provider.spec.tsx` | What the provider reads once and what it follows as it changes |
| `src/state/use-collections.spec.tsx` | A collections callback's answer marks the document saved; a rejection is a toast that changes nothing |
| `src/store/store/notify-changes.spec.ts` | Each `onChange` callback gets its own value and nothing else calls it |
| `src/components/bricks/copy-link-button/copy-link-button.spec.tsx` | Copy link, a link that is too long, and headers only when allowed |
| `src/store/transport/transport.spec.ts` | Each subscription protocol, and the request settings reaching the request |
| `src/store/execution/sent-headers.spec.ts` | Which header wins when two have the same name |
| `src/store/execution/preflight-sandbox.spec.ts` | The sandbox's script matches the hash a Content-Security-Policy allows |
| `src/standalone/provider-config.spec.ts` | The standalone page's endpoint, the server's options under a person's own, and what storage gives back |
| `src/standalone/local-collections.spec.ts` | Config collections are read-only and first; a person's own are changed and saved |
| `src/standalone/render-apiary.spec.ts` | `renderApiary` mounts Lab with Copy link and Preflight, starts again from what was kept, opens a share link, and cleans up |
| `src/standalone/render-apiary-page.spec.ts` | The GraphiQL options that are mapped, and a page that text in the bundle or the options cannot break out of |
| `src/standalone/standalone.browser.spec.ts` | In a real browser: the built bundle loads as a classic script with its icons, fonts and colors |
| `src/store/store/saved-state.spec.ts`                          | The `parseSaved*` functions keep good values and drop bad ones                                                                                               |
| `src/store/share/share-link.spec.ts`                           | A share link round-trips, carries headers only when allowed, and anything else decodes to `undefined`                                                        |
| `src/store/slices/schema/schema-slice.spec.ts`                 | Introspection goes through the host's transport, with env values filled in                                                                                   |
| `src/store/execution/preflight.browser.spec.ts`                | In a real browser: a preflight script runs in a sandboxed worker on an opaque origin with the page's globals hidden, and stops on cancel or after 30 seconds |
| `src/components/editor-names.spec.tsx`                         | Every editor has a name for assistive technology                                                                                                             |
| `src/components/bricks/sdl-viewer/sdl-viewer.browser.spec.tsx` | In a real browser: SdlViewer by keyboard, from moving a line to opening and closing its card                                                                 |
| `src/testing/axe.browser.spec.tsx`                             | In a real browser: axe finds nothing wrong with Lab, Runner, SdlViewer and SdlDiff, in light and dark                                                        |
| `src/theme/themeable.spec.ts`                                  | No style file has a hard-coded color                                                                                                                         |
| `src/theme/theme.browser.spec.tsx`                             | In a real browser: variables and `data-theme` change the colors, in the editor and in dropdowns, and a theme other than Hive loads |

```sh
# from the repo root
pnpm exec vitest run packages/web/apiary
pnpm --filter @graphql-hive/apiary typecheck
# real browser; the test browser check runs it too. The standalone spec reads the built bundle
pnpm --filter @graphql-hive/apiary build:standalone
pnpm --filter @graphql-hive/apiary test:browser
```

Not covered yet: the published package (nothing is published), and which variables are public.
