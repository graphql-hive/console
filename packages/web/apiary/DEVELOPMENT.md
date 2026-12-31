# Developing `@graphql-hive/apiary`

Apiary is a set of GraphQL building blocks: editors, schema views, a response pane, and the store
that runs operations. The same pieces make a one-button runner, a schema viewer, or the whole Lab.

```
design-tokens  ->  honeycomb-primitives  ->  apiary  ->  honeycomb
```

Apiary imports honeycomb-primitives for its controls and never imports honeycomb. Honeycomb places
Apiary pieces on its pages.

[README.md](./README.md) is for a host using Apiary. It lists the specs that hold what it says; a
change to what a host sees updates both.

## Commands

```sh
# from the repo root
pnpm --filter @graphql-hive/apiary foundry
pnpm --filter @graphql-hive/apiary typecheck
pnpm exec vitest run packages/web/apiary
# specs that need a real browser (*.browser.spec.ts and .tsx); the test browser check runs them too
pnpm --filter @graphql-hive/apiary test:browser
```

`pnpm --filter @graphql-hive/apiary yoga` starts a local GraphQL server for trying Live runs.

## The two kinds of pieces

- **Prop-driven pieces** work with no provider: `Editor`, `CodeView`, `SdlViewer`, `SdlDiff`,
  `SdlEditor`, `JsonEditor`. Everything they show comes in as props.
- **Store-driven pieces** read the store an `ApiaryProvider` makes: the bricks and panes, such as
  `DocumentGroup`, `ResponsePane`, `SchemaTree`, `OperationsList`. Assemblies build on them:
  `Workspace`, then `Lab`.

How many providers a host needs and where they go is on the Provider page in foundry
(`src/state/apiary-provider.md`).

Runners are assemblies too. `Runner` is Run, the operation, its variables and the response or the
events; `RunResult` is what a one-click Run shows under its button and runs itself with `autoRun`.
Honeycomb's RunSheet and RunResultPopover place them in a Sheet and a Popover, each in a provider of
its own seeded with `defaults.query`, so the store does the running.

## All logic lives in the store

Running and cancelling, transports, subscriptions, the preflight script, introspection, open
documents, recent runs and what is kept between visits all live in the store
(`src/store/store/create-apiary-store.ts`, one slice per concern under `src/store/slices`).
Components read it in one call, `const { query, setQuery } = useAppPick('query', 'setQuery')`, or
`useAppValue('query')` for a single key, and call its actions. Both are plain `use` functions, so
the hook lint rules see them. A component keeps only state about its own look, such as a menu being
open or a hover. What a component works out from store values to act on them (the variable a run is
missing, the curl command of a run, a value written into the variables) is a plain function under
`src/store/execution` or a store action, never code in the component.

## The provider

Everything a host gives Apiary goes through `ApiaryProvider`, in groups that say how each value
behaves:

```tsx
<ApiaryProvider
  connection={{ endpoint, headers, schema }}
  defaults={{ query, variables, documents, activeDocumentId, run, recentRuns, view, panelTab, environment, headers, preflightScript, preflightEnabled, settings }}
  onChange={{ documents, recentRuns, environment, headers, preflightScript, preflightEnabled, settings }}
  data={{ annotations, tags, collections, save, preflight, queryPlan, permissions }}
  setup={{ autoConnect, transport, fetch }}
  labels={{ runner: { run: 'Send' } }}
  notify={toast}
>
```

| Group        | What it is                                        | When it is read                      |
| ------------ | ------------------------------------------------- | ------------------------------------ |
| `connection` | Where operations go                               | At the start, then on every change   |
| `defaults`   | Where Apiary starts                               | Once. Later changes are ignored      |
| `onChange`   | Called as what is worth keeping changes           | The latest callbacks, on each change |
| `data`       | What the host knows about the API being worked on | At the start, then on every change   |
| `setup`      | How the store is wired                            | Once                                 |
| `labels`     | Strings over Apiary's English, by section         | At the start, then on every change   |

- **`defaults` never overwrite a person's edits.** They are read once, so a value the host loads
  from a server has to be there before the provider mounts.
- **Apiary stores nothing.** Each `onChange` callback gets the new value of the `defaults` entry
  with the same name, and the host saves it where it chooses. The Provider page in foundry lists
  them.
- **`data` is read-only to Apiary.** Any brick may show it. The provider only writes it to the store
  when an entry changes, so a host can pass a fresh object each render.
- **`store`** takes a store made with `createApiaryStore` instead of the groups, for a host or a
  preview that needs one by hand. `createApiaryStore` takes `initialState` (connection and defaults
  together), `onChange` and `data`.
- **A provider that leaves the page stops what its store has running**: a run, a subscription, a
  preflight script, an introspection. It calls the store's `dispose()`. A host that passes its own
  `store` calls `dispose()` itself.
- **`data.permissions.liveDisabled` holds in the store**, not in LabBar: `isMock`
  (`store/execution/is-mock.ts`) is what a run and every label read, so a Runner with no LabBar
  beside it is answered from the schema too.

### Provider or prop

- **In `data`:** anything about the API being worked on that more than one brick might show:
  annotations, collections, the save handler, the preflight script's sharing, query plans,
  permissions.
- **A component prop:** anything about one placement: which view this workspace shows, that a
  document pane is in Inline fields, the host's own controls at the end of the bar.

A brick does not pass host data down to the bricks inside it. Each reads what it shows from the
store.

### Field annotations

`data.annotations` and `data.tags` are what the host says about each field, by schema coordinate
(`Product.brand`): request counts, an owner, a cost. Apiary does not know what they mean. It shows
the tag and the value at the end of a field's row in the Schema tab and in Inline fields, and
`SdlViewer` takes the same shape as props. One value and one tag per field; the host writes the
text.

## Copy

Apiary has default English for everything it says, and every string can be overridden. A host gives
the strings it wants to change, and the rest stay as they are.

- Each section's strings live beside it in `<brick>.labels.ts`: an `XLabels` type and
  `defaultXLabels`. `src/labels/labels.ts` lists the sections.
- The provider's `labels` change strings everywhere, by section. A component's `labels` prop changes
  them for that placement only, over the provider's.
- A component reads its strings with `useLabels('<section>', labels)`. It works with no provider.
- A string with a value in it is a function:
  ``eventsReceived: count => `Events · ${count} received` ``.
- Code that is not a component takes the strings it shows as arguments.
- Names from GraphQL itself (type kinds, `... on X`, JSON paths) and units stay as they are.

## Accessibility

- Every editor Apiary places has a name from labels (`label` on `Editor`, `Json5Field` and
  `CodeEditor`). `src/components/editor-names.spec.tsx` lists them: add a new placement there.
- How a run ended is in a live region that is always in the page (`role="status"` in the response
  pane and on the Runner's response block), so it is read out. Text that changes every second, such
  as the listening clock, stays outside it.
- Removing or closing the thing that has the focus moves the focus: to the next tab, the next row,
  or the button that opened it.
- A list steered from a search field is a combobox with a listbox: the field keeps the focus and
  `aria-activedescendant` names the active option.
- Rows of a virtualized tree carry `aria-setsize` and `aria-posinset`.
- A reason shown in a tooltip is also the control's description.
- An editor shows the focus ring inside its own edge. A placement that draws a ring around the
  editor sets `EDITOR_RING` (`editor/editor-ring.ts`) to `transparent`, as the Runner does.
- `Editor` takes `description`, read after its name: how to leave an editor that binds Tab, and the
  keys of a read-only view.
- A pane is a named region: pass `label` to `Pane`.
- Screen readers skip gutters. What a gutter shows on a line also goes on the line in words: a
  source registers a `lineNote` (`sdl-shared/line-words.ts`) and puts the same words in a `data-`
  attribute that the theme draws in a hidden `::before` or `::after`. `describeLine` collects them.
- SdlViewer and SdlDiff have no cursor. The line their selection is on is highlighted while the
  keyboard has focus (`sdl-shared/line-keys.ts`), and each move is said through
  `EditorView.announce`:

  | Key                        | Does                                                             |
  | -------------------------- | ---------------------------------------------------------------- |
  | Up, Down, PageUp, PageDown | Move by line                                                     |
  | Home, End                  | First and last line                                              |
  | Enter                      | Selects the line, as a click does                                |
  | Left, Right                | Step through the type and directive names on the line            |
  | Enter on a name            | Goes to its definition. With Shift and Mod, opens its `typeHref` |
  | Space                      | Opens the line's hover card, and focus goes to its first control |
  | Escape                     | Closes the card                                                  |

- In Inline fields the boxes are for the pointer. The keyboard's way to add or remove a field is
  field search, opened with the `document.find-field` shortcut.
- New keyboard behavior gets a spec. `src/testing/axe.browser.spec.tsx` runs axe over Lab, Runner,
  SdlViewer and SdlDiff in light and dark; a rule that cannot pass yet goes in its `exceptions` with
  the reason.

## Components

- Styles are vanilla-extract `style({...}, 'debug-name')` from `src/theme`, with token values
  (`vars.*`, `typography.*`). No raw colors, sizes or spacing where a token exists.
- A store-driven component's root spreads `useInstanceAttr()`, so keyboard shortcuts reach the right
  instance when a page has more than one.
- Content in a portal (a popover, a menu panel, a dialog) is wrapped in `Scoped`
  (`components/primitives/scoped`) so it keeps Apiary's styles. `Scoped` takes children only:
  content that needs a class of its own spreads `scope` (`theme/scope`) on its own `div`.
- A wrapper whose style would be only flex direction, alignment and a token gap is a `Stack`, `Row`
  or `Grid` from honeycomb-primitives, not a style entry: `<Row gap={2} align="baseline">`. `render`
  gives it another element or attributes. Two cases keep their own style: a root that spreads
  `useInstanceAttr()`, because the layout components bring honeycomb's reset class and it would
  override the root's text style, and a portal's root, which needs `scope` on its own `div`.
- One line cut off with an ellipsis spreads `truncate`
  (`@graphql-hive/honeycomb-primitives/styles/truncate`).
- No `className` or `style` props on any component, the internal ones too: `PaneHead` takes a
  `kind`, `SkeletonBars` a `look`. No compound components. Lists draw each entry with a named
  component in the same file.
- Controls come from honeycomb-primitives. A hand-drawn control is only for code editor widgets,
  which are plain DOM.
- Effects list what they read: lint holds `react/exhaustive-deps` as an error. A listener, a
  CodeMirror extension or an effect that is set up once reads the newest handler through `useLatest`
  (`@graphql-hive/honeycomb-primitives/hooks/use-latest`). A ref is never written during render.
- An operation document is read through `parsedOperations` (`store/execution/parsed-document.ts`),
  never `parse` from `graphql`: it keeps one parse per text, so a key typed is parsed once however
  many bricks read it. The nodes are shared, so they are read and never changed.

## No compiler

React is 18 with no compiler, so nothing is memoized for us. Four rules keep renders small:

- State that changes on a key typed, a pointer move, a scroll or a timer lives in the smallest
  component that shows it.
- The entry component of a list that can be long is `memo`, and gets stable props: values, booleans
  and functions that keep their identity. A handler that has to read what is current is wrapped once
  and reads it through `useLatest`. SchemaTree's rows are the example.
- A component reads what it shows from the store, not the text it is worked out from: the document
  tabs select their titles, not `query`. A popover that is closed reads nothing.
- An effect is for something outside React: the DOM, a timer, an observer, an editor. A change that
  follows from an event belongs in that event's handler, and state that follows from a prop is
  worked out during render.

`memo` is not for everything else. On a component whose props are new on every render it only adds a
comparison.

## Preview data

The previews show the same demo project as honeycomb's: `@graphql-hive/nectar`'s storefront-api /
production. `src/testing/demo.ts` asks nectar for it once and exports the pieces a preview needs:
the API schema as SDL and built, the supergraph, each subgraph's SDL, the version before for a diff,
the saved collections and their operations, and what the last 30 days say about each field.

- Only previews and specs import `src/testing/demo.ts` or nectar. Components never do.
- New demo data goes into nectar's world, not into a new fixture file here.
- Nothing is behind the demo schema, so a local run on it is answered the way a Mock run is.
- A preview about a stress case, a broken schema or one exact line keeps a schema from
  `src/shared/test-schemas` or its brick's `__fixtures__`, as the specs do.

## Folders

```
src/
  components/
    bricks/<name>/     store-driven pieces, and the prop-driven editors and SDL views
    panes/<name>/      the document and response panes
    primitives/        Apiary's own small parts
  state/               ApiaryProvider, useAppPick, useAppValue, useOperation
  store/               the store: slices, transports, execution, what a host saves
  keyboard/            shortcuts
  theme/               style helpers and the scope reset
```

Each piece has `<name>.tsx`, `<name>.css.ts` and `<name>.preview.tsx` with
`export const nav: NavPath`, added to `foundry.config.ts`. `src/foundry-nav.gen.d.ts` is regenerated
from the config when foundry starts.
