# Developing `@graphql-hive/design-tokens`

The Cnsl_26 design tokens, generated from the Figma file. This package depends on nothing in the
workspace; `@graphql-hive/honeycomb` and everything above it read their values from here.

Nothing in `tokens/` or `src/` is written by hand. To change a token, change it in Figma, pull, and
generate.

## Layout

| Path                   | What it is                                                              | Edited by     |
| ---------------------- | ----------------------------------------------------------------------- | ------------- |
| `figma/pull.js`        | Plugin API script that dumps the Figma variables and styles             | hand          |
| `figma/raw.json`       | The dump, committed. The generator's only input                         | `pull.js`     |
| `scripts/generate.ts`  | Turns `raw.json` into every file below                                  | hand          |
| `tokens/*.tokens.json` | W3C DTCG token files, plus `tokens.resolver.json` for the themes        | `generate.ts` |
| `src/tokens.css`       | The `--hc-*` custom properties for Hive, light and dark                 | `generate.ts` |
| `src/themes/*.css`     | The same for each other theme, one file per theme                       | `generate.ts` |
| `src/load-theme.ts`    | `loadTheme`, which loads a theme's file when it is picked               | `generate.ts` |
| `src/vars.ts`          | `vars` (typed `var()` references) and `typography` (text style objects) | `generate.ts` |
| `src/values.ts`        | `themes`, `themeContexts`, and `colors`, `space`, `radius` resolved     | `generate.ts` |

## Commands

```sh
pnpm --filter @graphql-hive/design-tokens generate # rewrite tokens/ and src/ from figma/raw.json
pnpm --filter @graphql-hive/design-tokens typecheck
pnpm exec vitest run packages/web/design-tokens # from the repo root
```

There is no `build` script on purpose: the package exports its source, and a `build` script would
make the release tooling treat it as publishable.

## Updating tokens from Figma

1. Make the change in the Cnsl_26 Figma file (`MwW8L0WcuLCuiDhlU5X0fF`).
2. Run `JSON.stringify(await pull())` with the contents of `figma/pull.js` inside that file, through
   the Figma MCP server or a plugin console, and save the result as `figma/raw.json`. The script
   uses the plugin API because the Variables REST API is Enterprise-only. The MCP server returns at
   most 64 KB, less than the dump: there, write the UTF-8 bytes into the pixels of a grayscale PNG,
   fill a temporary rectangle with it, fetch the source image with `download_assets`, and delete the
   rectangle. Run prettier on the file after writing it.
3. Run `generate`.
4. Read the diff of `src/tokens.css` and `src/themes/`. It should contain the change you made in
   Figma and nothing else.
5. Commit `raw.json` and the generated files together.

`generate.spec.ts` fails when the committed files are not what the generator produces from the
committed `raw.json`, so a hand edit or a forgotten `generate` is caught in CI. It also checks that
light and dark define the same tokens and that every alias resolves in both.

## What the generator expects from Figma

It throws, naming the variable or style, when one of these does not hold.

- Variables live in one of four collections: `Palette`, `Color`, `Layout` and `Type`. Each
  collection's default mode is Hive, whatever it is named. `Layout` and `Type` have one more mode
  per theme, such as `Blueprint`, and a theme is every mode of `Layout` but the default. `Color` has
  Hive's light as its default mode, Hive's dark named the same but ending in `Dark`, and
  `<Theme> Light` and `<Theme> Dark` for each theme. The `Prototype` collection is skipped: it holds
  interaction state for the Figma prototype. A new collection has to be added to `readTokens`.
- A variable's name decides its type and unit:

  | Name                                           | Output                                                                          |
  | ---------------------------------------------- | ------------------------------------------------------------------------------- |
  | `space/*`, `type/*/size`, `type/*/line-height` | rem (the Figma px value / 16)                                                   |
  | `radius/*`, `shadow/*/*/{x,y,blur,spread}`     | px                                                                              |
  | `type/*/weight`                                | a number                                                                        |
  | `motion/duration/*`                            | ms                                                                              |
  | `motion/opacity/*`                             | a number                                                                        |
  | `motion/ease/*`                                | a string variable holding `cubic-bezier(a, b, c, d)` (Figma has no easing type) |
  | `font/*`                                       | a font stack, looked up in `FONT_STACKS`                                        |
  | any color variable                             | `color(display-p3 r g b)`, with `/ a` when it has alpha (see Color space)       |

  A number variable outside those names needs a new rule in `convert`.

- Every text style has its font family, size, weight and line height bound to variables, a line
  height in pixels and letter spacing in percent.
- Every effect style is made of drop or inner shadows only, each with its color bound to a variable.
  Its offsets, blur and spread may be bound to `shadow/*` length variables too; those stay out of
  the DTCG files and `vars`, and the shadow's own value spells them out.
- A new font family needs an entry in `FONT_STACKS`: the name the font is loaded under, then the
  fallbacks. Those names have to match the `@font-face` rules in `fonts/hive.css` (the Hive
  theme's fonts) or `fonts/themes.css` (every other theme's).
- The woff2 files in `fonts/` are copied from the Fontsource builds, with their OFL license texts
  beside them, instead of depending on the Fontsource packages. `fonts/` is the one folder here kept
  by hand. A host imports `@graphql-hive/design-tokens/fonts.css`, which is both files, or skips
  it when it already serves the families. A browser only downloads a family a page uses, so the
  theme fonts cost nothing until a theme is on. A page built into one file with its fonts inside,
  where every font listed is paid for, imports `@graphql-hive/design-tokens/fonts/hive.css` and
  offers only the Hive theme.

## Naming

A Figma name maps to code the same way everywhere:

| Figma                      | CSS                      | TypeScript             |
| -------------------------- | ------------------------ | ---------------------- |
| `accent/soft-edge`         | `--hc-accent-soft-edge`  | `vars.accent.softEdge` |
| `space/4`                  | `--hc-space-4`           | `vars.space[4]`        |
| `space/1-5`                | `--hc-space-1-5`         | `vars.space[1.5]`      |
| effect style `shadow/card` | `--hc-shadow-card`       | `vars.shadow.card`     |
| text style `body-dense`    | (the variables it binds) | `typography.bodyDense` |

- The prefix is `hc`.
- Figma can't put a dot in a variable name, so a half step is `N-M` there and the number `N.M` in
  TypeScript. That keeps `gap={1.5}` in line with the whole steps.
- A variable's Figma description becomes its `$description` in the JSON and its JSDoc in `vars.ts`.
  Write usage guidance there, in Figma, not in this repo.

## Color space

The Figma file's color profile is Display P3, so every color in it is a set of P3 coordinates, not
sRGB ones. `pull.js` records the profile in `raw.json`, and the generator follows it:

- `tokens.css` writes each color as `color(display-p3 r g b)` with Figma's own numbers, so a P3
  screen shows what Figma shows. A browser on an sRGB screen maps the color into its gamut.
- `values.ts` and the `hex` in the DTCG files are the nearest sRGB color, for canvas and email. The
  most saturated colors are clipped there, so their hex is not the one Figma's picker shows
  (`pollen/300` is `E1FF00` in Figma and `#d9ff00` in sRGB).
- A contrast ratio quoted in a description is measured from the P3 values.

If the file's profile were sRGB, the generator would write hex as before.

## Themes

Hive is the default theme, in light and dark. Every other theme is a mode in Figma and a pair of
`data-theme` values here, `<theme>-light` and `<theme>-dark`, such as `synthwave-dark`. `values.ts`
lists them as `themes` and `themeContexts`.

`tokens.css` declares everything under `:root, [data-theme='light']` and redeclares the colors under
`.dark, [data-theme='dark']`. The dark block also carries Hive's own values for what the themes
change, so a Hive scope inside a themed one looks like Hive.

Each other theme is its own file, `themes/<theme>.css`, so a page loads only the theme in use. It
has one block shared by the theme's two schemes, with the palette colors only that theme uses and
the layout and type values it changes from Hive's (fonts, radius, shadow lengths), then a block per
scheme with its colors. A palette family that Hive uses, or that nothing uses, stays in
`tokens.css`.

Every scheme's block repeats the shadows so the colors and lengths they reference resolve against
its own. Each block sets `color-scheme`.

A shadow length no theme changes is written out in px. One a theme changes is a `--hc-shadow-*`
variable.

In the DTCG files, `tokens.resolver.json` has one `theme` modifier with a context per `data-theme`
value: its `color.<id>.tokens.json`, and for a theme other than Hive its `theme.<name>.tokens.json`
of the layout, type and shadow tokens it changes.

A host imports `@graphql-hive/design-tokens/tokens.css` once and sets `data-theme` on the root
element, or on any element to theme only what is inside it.

For a theme other than Hive, the host loads the theme's file before it sets `data-theme`. Without
the file the attribute matches nothing and the page falls back to Hive light.

- `await loadTheme('synthwave')` loads it when it is picked. It needs a bundler that can import CSS.
- `import '@graphql-hive/design-tokens/themes/synthwave.css'` loads it with the page.

## Public surface

- `vars` and `typography` are what styles use.
- The palette (`--hc-palette-*`) and the colors a shadow is made of are in the CSS but deliberately
  absent from `vars`: they are implementation detail. Don't reference them from a component; if a
  component needs a color that has no semantic token, add the token in Figma.
- `colors`, `space` and `radius` in `values.ts` are resolved values for places that can't read CSS
  variables (canvas, email). Styles use `vars`.
- The DTCG files are exported as `@graphql-hive/design-tokens/tokens/<name>.tokens.json`, for tools
  and for anything that needs a token's alias, description or both color spaces. Honeycomb's color
  previews read them.

## Rules

- No typed-in design values. When a component needs a color, type style, radius, shadow, spacing
  step or motion value that Figma only has as a literal, add the variable or style in Figma first,
  pull, and use the token.
- No hand edits to generated files.
- Keep dependencies to a minimum. The generator's only dependency is `prettier`, so the files are
  committed as formatted.
- The package is private. It is in the changeset `ignore` list and guarded in
  `scripts/validate-changesets.ts`; changes here need no changeset.
