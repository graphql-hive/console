Every color token by group, with its value in both themes. The previews are split by group:
Backgrounds, Borders, Text and so on.

## Reading a row

- The name (`bg/raised`) is the Figma variable. The line under the description gives the CSS custom
  property and the `vars` path for the same token.
- The description is the job the color has. Pick a color by its job, not by how it looks.
- Each theme shows the alias the token points at, when it has one, and then the color four ways: in
  its own color space, in OKLCH, as an sRGB hex, and as the hex Figma's picker shows.

## In use

A color with an **In use** link has a component that uses it for the job in its description. The
link opens that preview and rings the element to look at. Hover the link to read where to look
before you go.

Some colors only show in a state, such as a hover fill or the focus ring. The ring then marks the
element to hover or focus; it does not put it in that state.

A color with no link has no component using it yet.

## Keeping the links right

The links come from `colors-in-use.ts`. Update it when a component is the first to use a color, and
when you change a preview an entry points at: moving or reordering what the preview renders can
leave a link ringing the wrong element, and nothing fails when it does. The rules for the selectors
are in `DEVELOPMENT.md`, under Previews.
