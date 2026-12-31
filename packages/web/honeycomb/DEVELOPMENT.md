# Developing `@graphql-hive/honeycomb`

The Cnsl_26 design system: layout primitives, controls and presentational parts, styled with
vanilla-extract from `@graphql-hive/design-tokens`.

Honeycomb has to work outside the console (Apiary will use it without the app around it), which is
where most of the rules below come from: plain props, its own reset, its own cascade layers, no host
assumptions.

```
design-tokens  ->  honeycomb-primitives  ->  apiary  ->  honeycomb  ->  web/app
```

## The primitives package

The primitives, Icon, Tooltip, Popover, Menu, CodeLabel and the style helpers they use live in
`@graphql-hive/honeycomb-primitives` (`packages/web/honeycomb-primitives`). Apiary builds on them,
and honeycomb builds on Apiary, so the primitives can't sit in honeycomb without a cycle.

- Honeycomb re-exports every primitive from `src/index.ts`. Hosts keep importing from honeycomb.
- Inside honeycomb, import components from `@graphql-hive/honeycomb-primitives` and style helpers by
  path, such as `@graphql-hive/honeycomb-primitives/styles/layered`.
- A primitive's previews and docs page stay here, in the folder the component used to be in, because
  previews use Stack, Row and the preview styles. The primitives package has no foundry.
- Nothing in the primitives package imports honeycomb or Apiary.

## Commands

```sh
# from the repo root
pnpm foundry:honeycomb
pnpm --filter @graphql-hive/honeycomb typecheck
pnpm exec vitest run packages/web/honeycomb
# specs that need a real browser (*.browser.spec.tsx); the test browser check runs them too
pnpm --filter @graphql-hive/honeycomb test:browser
```

Every browser spec runs in Chromium. `vitest.browser.config.ts` lists the few that also run in
Firefox and WebKit, where the engines differ: hover, `:has()` and pointer events.

The app's foundry takes the default port and the Laboratory's takes 5174, so all three can run at
once.

There is no `build` script on purpose: the package exports its source. A host needs the
vanilla-extract plugin in its bundler to compile the `.css.ts` files.

## Layout

```
src/
  index.ts                  every public export
  components/               one folder per Figma "Components / …" page
    foundations/            Icon (icon/icons.svg is the path data, written from Figma) and Logo
    layouts/                Page and the rest of the page frame, and the previews of Stack, Row and Grid
    primitives/             the small parts: Button, Input, Tag, Card, Tabs…
    patterns/               Avatar, Explainer
    floating/               anything that floats: Floating itself, Tooltip, Popover, Dialog,
                            Sheet, Toast, Menu
    navigation/             Header, Sidebar, Navigator, CommandMenu, the panels, PageToolbar…
    forms/                  Field, Form, Steps, ReviewRows
    data/                   Table, Stat, the charts…
    filters/                the filter row, menus and panels, and the date range
    blocks/                 Block and the content blocks
      editing/              the dashboard and its editing parts
    <group>/<component>/
      <component>.tsx         the component (.ts when it has no JSX)
      <component>.css.ts      its styles
      <component>.preview.tsx its foundry previews
      <component>.md          its foundry docs page, when it needs one
  hooks/                    shared hooks (use-shortcut)
  fixtures/                 the wording, the queries sent to nectar, and the data of component previews and drawn states
  foundations/              previews of the tokens, and the styles previews share
  screens/<area>/<page>/    whole pages, as previews only (see "Screens")
  flows/                    tasks done from start to finish
  testing/                  helpers and setup for the specs
figma/pull-icons.js         exports the icons from the Figma file
```

## Using it in a host

```ts
import '@graphql-hive/design-tokens/tokens.css'
import '@graphql-hive/design-tokens/fonts.css' // optional
```

- Set `data-theme="light"` or `"dark"` on the root element.
- The fonts import is opt-in. Components only name the families; a host that already serves
  Instrument Sans, JetBrains Mono and Redaction skips it.

## Adding a component

1. Build it in `src/components/<group>/<name>/` as the three files above, in the group named after
   the Figma page it is on. Start from the Figma component: variant and property names follow
   Figma's.
2. Export the component and its props type from `src/index.ts`, in alphabetical order. For a
   component that takes a list, export the entry type too, and not the component that draws one
   entry (see The props rule).
3. Add it to the `nav` tree in `foundry.config.ts` under the same group, and set
   `export const nav: NavPath = 'Group/Name'` in the preview file.
4. Write `<name>.md` if the component needs a docs page (see Docs pages).
5. If it is the first to use a color for its job, add the entry to
   `src/foundations/colors-in-use.ts` (see In use links).
6. Typecheck, then check the previews in both themes.

`src/foundry-nav.gen.d.ts` is gitignored and only rewritten when foundry starts. After adding a nav
entry or switching branches, a `NavPath` type error usually means that file is stale.

## Components

- **Plain props.** No urql, router, app or codegen types. Lint bans `urql`, `@urql/core`,
  `@tanstack/react-router`, `@hive/**` and `@/**` here.
- **Build on Base UI** whenever it has the primitive (`Button`, `Tabs`, `Field`, `Input`, ...). It
  brings the keyboard and ARIA behavior; honeycomb adds the look.
- **No `className` or `style` props.** Props that extend a Base UI or DOM type omit them:
  `Omit<BaseButton.Props, 'className' | 'style' | 'children'>`. A look that isn't offered is a new
  variant, decided in Figma first. This holds for every component, the ones that are not exported
  too: `Scroller` takes `grow`, `maxHeight` and `padding`, never a class. A `div` a component draws
  itself takes its own class as usual.
- **`render` for the element.** A component that can be another element takes Base UI's `render`
  prop through `useRender`: `<Text render={<h2 />}>`, `<Link render={<RouterLink to="..." />}>`.
  This is how a host passes its router's link.
- **Named variants.** `variant`, `size`, `tone`, `kind` as string unions, each with a default.
- **Icons by name.** A component that shows an icon takes `icon?: IconName` and renders `<Icon>`
  itself, so the size and color are right. It does not take a node.
- **Accessible names are required where nothing visible gives one.** An icon-only control takes a
  required `label`; use a discriminated union so the types enforce it (see `ButtonProps`).
- **Types.** Props are a `type` named `<Component>Props`. Components are functions returning
  `ReactElement` (no `FC`, no `PropsWithChildren`). Controls that a host needs a ref to use
  `forwardRef`.
- **Doc comments** go on the exported component and on each prop that needs one, and say when to use
  it, not what its type is. They are the documentation a consumer sees in their editor.
- **Effects list what they read.** Lint holds `react/exhaustive-deps` as an error in honeycomb,
  honeycomb-primitives and Apiary. A listener or effect that is set up once and has to call the
  newest handler reads it through `useLatest`
  (`@graphql-hive/honeycomb-primitives/hooks/use-latest`). A ref is never written during render.
- **Shared behavior is a hook** in `honeycomb-primitives/src/hooks/`, imported by path. A list whose
  focus stays on a field or on the listbox while the arrow keys move a highlight uses
  `useActiveDescendant`; Enter, Space and Escape stay with the component. A drag by pointer uses
  `useDragSession` for the press, the slop, the scroll near an edge and every way the drag ends;
  what is lifted and where it lands stay with the component.

## No compiler

React is 18 with no compiler, so nothing is memoized for us. Four rules keep renders small:

- State that changes on a key typed, a pointer move, a scroll or a timer lives in the smallest
  component that shows it.
- The entry component of a list that can be long is `memo`, and gets stable props: values, booleans
  and functions that keep their identity. A handler that has to read what is current is wrapped once
  and reads it through `useLatest`. FilterPanel's options and ResourcePickerColumn's rows are the
  examples.
- A hook that hands back a list along with its methods, as Base UI's toast manager does, is called
  in one place, and the methods go down a context of their own. `useToast` is the example.
- An effect is for something outside React: the DOM, a timer, an observer, an editor. A change that
  follows from an event belongs in that event's handler, and state that follows from a prop is
  worked out during render.

`memo` is not for everything else. On a component whose props are new on every render it only adds a
comparison.

## The props rule

A host uses a honeycomb component by passing props. It never assembles one from parts.

1. **Data in, callbacks out.** No fetching, storage, URL reading or clipboard, and no provider
   required around a component. Toasts are the one exception: they use what Base UI supplies.
2. **App state is controlled.** Open state, selection, sort, page, filter value, date range and form
   values are props with a change callback. State that is only about the look stays inside: hover, a
   "copied" confirmation, a flyout delay. A popover a component opens for itself, such as a row's
   panel in FilterMenu, also keeps its own open state: nothing outside has a reason to set it.
3. **Lists are arrays.** A menu, tab row, segmented control, radio group, table, legend or button
   row takes an array prop: `items`, `tabs`, `options`, `steps`, `columns` and `rows`, `actions`.
   The entry type is exported (`MenuEntry`, `TabEntry`, `RadioOption`). The component that draws one
   entry is not: `index.ts` exports no `MenuItem`, `Tab` or `Segment`. Inside honeycomb every list
   draws its entries with a named component in the same file (`ProjectListItem`, `BarsItem`), never
   inline in the `map`.
4. **Slots are for bigger pieces.** Header takes its Context button and search, a Page its head and
   body, a Dialog or Popover its body, a Card its content, a panel its trigger.
5. **Buttons and links inside a component are data**, not slots: `action`, `link` and `actions` take
   props objects such as `{ label, onClick }` (`ButtonAction`, `LinkAction`).
6. **A look is a variant** before it is a new component.
7. **Anything that goes somewhere works with a router**, without honeycomb depending on one. A
   single link component (`Link`, a `Button` with `href`) takes anchor props and a ref, so a host
   wraps it once with TanStack's `createLink`. An entry in an array takes `href` and `render`, so a
   host passes `render={<RouterLink to="..." />}` per entry.
8. **Shortcuts are opt-in.** A component listens on the window only when given keys.
9. **All copy is props.** No visible string and no label for assistive technology is written inside
   a component. A component with wording takes a required `labels` object, typed per component; a
   string with a value in it is a function. Honeycomb exports no English.
10. **Preview data comes from nectar.** Previews, flows and screens ask `@graphql-hive/nectar`, the
    stand-in for the GraphQL API, and pass the answer on as plain props. Components never import it;
    lint holds that.
    - An area's queries and mutations are in `src/fixtures/queries/<area>.ts`, each beside the
      function that turns its answer into a component's props.
    - `src/fixtures/nectar.ts` has the one nectar and its hooks: `useAnswer` answers straight away,
      for the shell and for a screen whose loading and failed states are drawn; `useAsked` answers
      as a server does, for a screen with a `network` control that can slow or fail the request.
    - What a preview changes is kept in the browser (`browserStore`), so it is there after a reload.
      A screen on nectar spreads `sessionControls` into its controls and wraps what it renders in
      `Session`: `viewAs` answers as another named member, and flipping `reset` forgets every
      change.
    - A screen takes its organization from `useScreenOrganization()` and spreads the `shell` it
      returns onto `FixtureShell`. Someone viewed as who is not in that organization lands in one of
      theirs, which is how northwind's members show single sign-on, SCIM and groups.
    - A mutation goes through `send(document, variables)`, which gives back why nectar refused it,
      or nothing. Say the refusal in a danger toast or on the form's field.
    - A state option that the organization and the member already produce is real: "view only" and
      "no access" also follow the `viewerCan*` answers. Loading, couldn't load and a state matched
      to one Figma frame stay hand-written.
    - `queries/queries.spec.ts` runs every query in that folder and fails if one reads a field
      nectar only answers with a placeholder. Write the answer in nectar when it does.
    - New preview data goes into nectar's world, not into a new fixture file. What is left in
      `src/fixtures` is wording, the props of component previews, and the drawn states of screens.
    - The types for the queries are written into `src/fixtures/__generated__/` (gitignored) by the
      root `codegen.mts`. The dev watcher and CI write them; do not run `pnpm graphql:generate` by
      hand.
    - Wording is not data. It stays in `src/fixtures/labels.ts` and the area's fixture file.

```tsx
<Menu
  trigger={<Button>Actions</Button>}
  items={[
    { label: 'Rename', icon: 'pencil-simple', onSelect: rename },
    { type: 'checkbox', label: 'Show archived', checked, onCheckedChange },
    { type: 'divider' },
    { label: 'Docs', href: docsHref, render: <RouterLink to="/docs" /> },
    { label: 'Delete', tone: 'danger', onSelect: remove }
  ]}
/>
```

## Styles

Everything is vanilla-extract: `style`, `styleVariants`, and `recipe` from
`@vanilla-extract/recipes` for variants. No sprinkles, no Tailwind, no `cva` or `tailwind-merge`
(lint bans the last two).

```ts
export const tagStyles = {
  tag: recipe({
    base: [
      resetStyles.box,
      layered({
        ...typography.tag,
        ...focusRing,
        ...transition('background-color'),
        display: 'inline-flex',
        gap: vars.space[1],
        borderRadius: vars.radius.sm
      })
    ],
    variants: {
      tone: {
        neutral: layered({ background: vars.fill.neutral, color: vars.text.secondary })
      }
    }
  })
}
```

```tsx
import { tagStyles } from './tag.css'

const Tag = ({ tone }: TagProps) => <span className={tagStyles.tag({ tone })} />
```

### Cascade layers

All honeycomb CSS sits in the global layers `hc.reset`, `hc.base` and `hc.components`, declared in
that order by `layers()` in `../honeycomb-primitives/src/styles/layers.ts`. The names are global so
a host can place `hc` among its own layers. Unlayered host CSS wins over all of it, which is what
lets a consumer restyle a component.

Every style file that names a layer gets the whole order declared at its top, because `layers()`
declares it in whichever file calls it. A production build loads style chunks in any order, and the
layer a browser meets first is the weakest; this keeps the reset under the components without the
host declaring anything. Always take a layer name from `layers()`, never as a string.

- Every component rule goes through `layered()` (or `'@layer': { [layers().components]: ... }`), in
  the base and in every variant. A rule left unlayered beats every layered one, including the
  variants meant to override it.
- The styles in `foundations/foundations.css.ts` are for previews only and are unlayered.

### Reset

Honeycomb can't count on a host's reset, so every element a component renders starts from
`resetStyles.box`, whatever tag it is: `border-box`, no margin, padding, border or background, and
inherited color and font. Put it first in the `style([...])` or recipe `base` array.

### Tokens

- Colors, radii, shadows, spacing and motion come from `vars`. Text comes from spreading a
  `typography.*` style. See the design-tokens `DEVELOPMENT.md` for the naming.
- No typed-in design values. If Figma has the value only as a literal, add the variable or style in
  Figma, pull the tokens, then use it.
- Sizes specific to one component (a control's height, a minimum width) are written in `rem`.
  Hairlines, outlines and shadow offsets are `px`.

### Shared helpers (`../honeycomb-primitives/src/styles/`)

| Helper                       | Use                                                                                                                                                                 |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `layered(rule)`              | Puts a rule in `hc.components`                                                                                                                                      |
| `resetStyles.box`            | The reset class, first in every element's styles                                                                                                                    |
| `focusRing`                  | The 2px focus ring. Spread into a layered rule                                                                                                                      |
| `focusRingInside`            | The same ring drawn inside the control, for a control whose container clips what is outside it                                                                      |
| `truncate`                   | One line, cut off with an ellipsis. Spread into a layered rule                                                                                                      |
| `visuallyHidden`             | Out of sight but still read by assistive technology. Spread into a layered rule                                                                                     |
| `targetArea`                 | A 24px hit area around a control drawn smaller. Spread into a layered rule, and its `selectors` beside the rule's own                                               |
| `edge(color)`                | The 1px inside edge, as a `boxShadow` value or the first shadow in a list                                                                                           |
| `dotStyles.dot`              | The 7px round status dot. Compose it and give it a `background`                                                                                                     |
| `transition(...props)`       | Animates the named properties on the one curve at the quick duration, only for people who haven't asked for less motion                                             |
| `steadyTransition(...props)` | The same at the steady duration, for a surface that changes size or moves                                                                                           |
| `skeletonStyles.bar`         | The bar that stands in for a line of text while it loads. Compose it and give it a width and a height                                                               |
| `skeletonPulse`              | The slow fade of a loading shape, only for people who haven't asked for less motion. `skeletonStyles.bar` has it; spread it into a layered rule for any other shape |
| `gapVariants(steps?)`        | One recipe variant per spacing step, for a `gap` prop typed `Space`                                                                                                 |
| `savedNote`                  | The "Saved!" beside a control whose change was just saved                                                                                                           |
| `listStyles.list`            | The `ul` of a list block: a column with no markers                                                                                                                  |
| `listStyles.rule`            | The hairline of a list row: `above` every row, or `between` rows. Compose it into the row                                                                           |

`focusRing` carries its own `selectors`. A rule that spreads it and also has `selectors` has to
spread them again, or the ring is lost. It is never the value of a selector
(`'&:focus-visible': focusRing`): vanilla-extract drops the selectors inside it, and the ring with
them.

```ts
layered({
  ...focusRing,
  selectors: {
    ...focusRing.selectors,
    '&[data-disabled]': { opacity: 0.5 }
  }
})
```

### Conventions

- **One export per style file**: `<fileName>Styles` (`menu-panel.css.ts` → `menuPanelStyles`,
  `sidebar.preview.css.ts` → `sidebarPreviewStyles`), imported by name, never `import * as`. Write
  each style inside the object. Helpers, and a style that another style in the file refers to (as
  `${item}:hover &` or in a `style([...])` array), are `const`s above it; list the style in the
  object by name. Dev class names carry the object name (`button_buttonStyles_segment`).
- **Edges are inset box-shadows**, not borders: `boxShadow: edge(vars.border.default)`, or
  `` `${edge(vars.border.default)}, ${vars.shadow.popover}` `` with another shadow. That matches an
  inside stroke in Figma and keeps the edge out of the box's size.
- **States come from attributes**, not toggled classes: `:hover`, `:focus-visible`, `:active`, and
  the attributes Base UI sets (`data-disabled`, `data-active`, `data-pressed`, `data-popup-open`,
  `data-invalid`). Exclude disabled from hover and pressed: `'&:hover:not([data-disabled])'`.
- **Disabled** is the resting look at half opacity with `cursor: not-allowed`.
- **Sliding indicators** (the tab bar, the segment thumb) are one element per list, positioned with
  the `--active-tab-*` variables. Base UI's Tabs sets them; a component without them measures with
  `useActiveRect`.
- **Shared looks share a style file.** Tabs drawn as a track and SegmentedControl both use
  `segmented-control/segment.css.ts`; Textarea uses `input/input.css.ts`.
- **Comments** stay rare: one line where a value or selector has a reason the code can't show.
  Anything that applies to more than one file belongs in this document.

## Layout primitives

`Stack`, `Row` and `Grid` take a required `gap` as a step of the spacing scale (`gap={4}` is 16px,
`gap={1.5}` is 6px). Use them for spacing between components; a component's own styles don't set
outer margins. `Card`'s `panel` variant is the one exception: it hangs one step into the gutter so
its content lines up with a tray or open card beside it.

They live in the primitives package (`../honeycomb-primitives/src/components/layouts/`), so the
primitives and Apiary use them too. Their previews and docs pages are here.

- `Stack` takes `align="start"` to keep each child at its own width.
- `Row` takes `align` (`center` by default, `start`, `baseline`, `stretch`) and `wrap`.
- `Grid` takes `columns` (2, 3, 4), a `gap` of 3, 4, 6 or 8, and `align="start"`.

A wrapper whose style would be only flex or grid direction, alignment and a token gap is a `Stack`,
`Row` or `Grid`, not a style entry. `render` gives it another element or attributes:
`<Stack gap={2} render={<ul aria-label={label} />}>`. It stays a style entry when the element also
carries another class, switches class by a prop, is a list block's list (`listStyles.list`), or is
handed to a library as a class name.

`resetStyles.box` already sets `minWidth: 0`, no margin or padding and `listStyle: 'none'`, so a
rule that composes it does not repeat them.

## Icons

There is no icon package (lint bans `@phosphor-icons/**` and `lucide-react`). The icons are the
`Icon / <name>` components on the **Components / Foundations** page of the Cnsl_26 Figma file
(`MwW8L0WcuLCuiDhlU5X0fF`), kept in `../honeycomb-primitives/src/components/foundations/icon/` as
one sprite, `icons.svg`, with a `<symbol>` per icon, and the list of names in `icon-names.ts`.
`Icon` draws a symbol with `<use>`, so the path data is one cached file and not part of the
JavaScript. A browser only loads `<use>` from the page's own origin, so a host has to serve its
built assets from there.

To add or change one:

1. Add or edit the `Icon / <name>` component in Figma. It has to be plain paths on a 16px grid; the
   pull throws on anything else.
2. Run `JSON.stringify(await pullIcons())` with the contents of `figma/pull-icons.js` inside the
   file, through the Figma MCP server or a plugin console.
3. Write `symbols` between the `<svg>` tags of `icons.svg` and `names` into `icon-names.ts`, keeping
   both headers and the name order. `IconName` and `iconNames` follow from the names, and
   `icon.spec.tsx` fails when the two files disagree.

Most glyphs are Phosphor Icons (Regular), which is why `LICENSE-phosphor.txt` ships beside them.
Icons fill with `currentColor` and are sized in rem: 16 by default, 12 in small places.

## Fonts

The font files live in `design-tokens/fonts/`, so every package that reads the tokens can load them
without depending on honeycomb. See the design-tokens `DEVELOPMENT.md`.

### List blocks

A list block (`ProjectList`, `ChecksList`) builds its rows from shared parts, so a change to how
rows link, hover or divide is made once:

- The row's name is `RowTitle`
  (`../honeycomb-primitives/src/components/primitives/link/row-title.ts`). With `href` it is the
  link, the whole row is its click target, the name underlines on hover and the focus ring goes
  around the row. The row is `position: relative`. `variant` picks the text style.
- The entry type is `RowLink & { ... }`, so every list takes `href` and `render` the same way.
- The list is `listStyles.list` and the row composes `listStyles.rule`, or the list adds
  `listStyles.spaced` when its rows are set apart by space with no hairline.
- A row drawn like a menu row (`ActionList`) is `listStyles.menuRow` around the menu's `RowContent`.
  It lifts on hover when it is a link or a button.

## Previews

- One `Playground` per component, first in the file, with a control for every prop.
- Further previews show states that look different side by side (`Tones`, `Sizes`, `States`). No
  previews that differ only in markup.
- Wrap the content in `foundationsStyles.page`, and lay it out with `Row`, `Stack` and the other
  helper classes in `foundations/foundations.css.ts`.
- Use the real component in the way a screen would. No real names, emails or customer slugs as
  example data.
- Keep the `nav` tree in `foundry.config.ts` organized by the existing groups: Foundations, Layout,
  Primitives, Labels, Navigation, Surfaces, Forms.
- A content block's previews use `BlockStage` and `BlockStates` from
  `src/fixtures/block-states.tsx`: a stage is the block at the width Figma draws it (`s`, `m`,
  `full`), and `BlockStates` draws the empty, no-access, loading and error blocks from a list.

### Docs pages

A markdown file beside a preview file, with the same base name (`button.md` beside
`button.preview.tsx`), is that component's page in foundry. The shelf shows a docs icon beside the
group, and the page lists the group's previews under it.

Write one when there is something the previews and the prop doc comments can't show:

- a choice between this component and one like it (Tabs or SegmentedControl, Status or Tag)
- a rule for using it (one `primary` Button per view, a Banner is not for the result of an action)
- the kinds of entry a list takes (Menu's `items`, Tabs' `tabs`)
- for a flow, what the flow covers and what to try in it

A component whose doc comment says it all (Count, Avatar, Logo) gets no page. Decide this for every
new component and every new flow, and update the page when a change makes it wrong.

Writing one:

- The page already has the group's name as its title. Start with a sentence of prose and use `##`
  for sections.
- Say when and how to use the component. Don't list props: the doc comments are the source for
  those, and the info mark on each control shows them.
- Rules that came from a design decision are copied from the handoff doc or the Figma component
  description, not reworded from memory.
- One page per nav path. Sidebar has two preview files on one path; its page is `sidebar.md`.
- GitHub-flavored markdown, and HTML such as `<kbd>` passes through. Code blocks are not
  highlighted.

### In use links

On Foundations / Colors, a color's **In use** link opens the preview that shows the color doing its
job. The entries are in `src/foundations/colors-in-use.ts`: the preview, a line saying where to
look, and a `highlight` selector. Foundry rings every element the selector matches when the link is
followed, through the `_highlight` search param.

Writing a `highlight`:

- Select by what the component already renders for assistive technology or state: a role,
  `aria-current`, `aria-pressed`, `[readonly]`, an `href`.
- When nothing like that tells the elements apart (the variants of Button, the tones of Tag), select
  by position with `nth()`.
- Never select by class name. The names vanilla-extract writes change between builds.
- For a color that only shows in a state (a hover fill, the focus ring, the tooltip), ring the
  element to hover or focus, and say so in the line: "Hover the soft button." The ring does not put
  anything in a state.
- Leave `highlight` out when the whole page is the answer, as for `bg/canvas`.

The preview path is typed, so renaming a preview fails typecheck. The selector is not: one that
matches nothing is ignored without an error, and a positional one can ring the wrong element after a
preview is reordered. After changing a preview that an entry points at, follow its In use link and
check the ring.

The same param works for any link to a preview, from a docs page or another preview. Build the value
with `encodeURIComponent`.

## Tests

Specs run from the repo root with the shared `vitest.config.ts`, which already has the
vanilla-extract plugin. That config never caches compiled `.css.ts` modules: they bake in token
values, so a cached one would go stale after a token change.

Test behavior that is easy to break and hard to see (keyboard handling, what is announced, a
selection that can't be emptied). The look is checked in the previews.

A `*.spec.tsx` in this package or in `honeycomb-primitives` runs in jsdom, in the `honeycomb`
project of the root config. Specs in `honeycomb-primitives` import `describe`, `it` and `expect`
from `vitest`.

### Accessibility

- New keyboard handling, focus movement or ARIA wiring gets a jsdom spec beside the component.
- `src/testing/axe.browser.spec.tsx` runs axe over a fixed list of previews, in light and dark. It
  finds structure, names, contrast and target size, not keyboard behavior. A rule that cannot pass
  yet goes in its `exceptions` with the reason; that list is the open work.
- Removing the thing that has the focus (a tag, a chip, a tab) moves the focus somewhere useful.
- A Tooltip that says more than the control's name takes `describes`.
- A Slider whose numbers are not what the person is choosing takes `valueText`.
- A control drawn smaller than 24px takes `targetArea`, so it is still easy to hit.
- A button that turns itself off while it works (Load more, Send a test) takes
  `focusableWhenDisabled`, so the focus stays on it. Not a submit button: Enter in a form goes
  through it.
- What can be dragged can be moved with the keyboard, and each move is said in a polite live region
  (Dashboard, Navigator pins).
- A list role holds only its own kind of child. Document tabs keep the close button and rename field
  beside each tab, so an empty element is the `tablist` and owns the tabs with `aria-owns`.
- A button that stands in for a field's control spreads `useFieldMessage()`, as Select does, so it
  is described by the Field's help or error line.
- The first control to focus in a sheet or a step is found with `firstControl`
  (`src/hooks/first-control.ts`), which skips the hidden inputs Base UI draws controls over.

## Dependencies and publishing

- Keep dependencies to a minimum: Base UI, vanilla-extract and the design tokens. Before adding one,
  check whether a file in the repo does the job (the fonts and icons are both files). A dependency
  shared with another workspace package goes through the pnpm catalog.
- The package is private. It is in the changeset `ignore` list and guarded in
  `scripts/validate-changesets.ts`; changes here need no changeset.

## Screens

A screen is a foundry preview of a whole page, not a component: the app assembles its routes its own
way, so everything worth shipping lives in the pieces a screen lays out.

- Folders and nav follow the app's routes, not the Sidebar or the Figma page names:
  `src/screens/target/history/` is `Screens/Target/History`, the page at
  `/projects/$projectId/targets/$targetId/history`, though the Sidebar and Figma have History under
  Schema. The areas are Getting in, Organization, Project and Target, with Profile settings and
  Manage instance beside them as they are outside an organization. A page under another page's route
  is under it in the nav: `Screens/Target/Insights/Operations/Operation` is
  `/insights/operations/$operationId`.
- Every screen sits on the page layout its Figma frame uses (`PageWide`, `PageArticle`, `PageRail`,
  `PageFull`, `PageFocus`, `PageEntry`), inside `FixtureShell` where the layout has the app's
  chrome. A screen never lays out its own frame, head or bar: the head is a `PageHead`, controls go
  in the layout's `bar`, and the page's main action goes in the PageToolbar.
- Foundry and the app have the same structure. `FixtureShell` is what a layout route is: it renders
  `Shell` with the Header and Sidebar, and the screen inside it is what a leaf route renders at the
  Outlet, one page layout with its PageToolbar. A route's pending and error components render that
  same page layout with its blocks loading or failed.
- Screens are not routed together in foundry. What a screen changes through nectar is there on the
  next screen, and links between screens are `#`.
- A page's pieces live beside its preview until a second page uses them, then move to
  `src/components/<group>/`.
