An icon from the Console 2026 set, by name.

## Rules

- Icons fill with the color of the text around them.
- 16px is the default size. 12px is for small places, such as inside a Tag or after a Link.
- Leave `label` out when the icon sits beside its label. Give it one when the icon stands alone and
  means something.
- A component that shows an icon takes the name (`icon?: IconName`) and renders the Icon itself, so
  the size and color are right. It does not take a node.

`iconNames` lists every name. The All Icons preview shows them.

## Adding one

There is no icon package. The icons are the `Icon / <name>` components in the Figma file, kept as
path data in `src/icon/glyphs.ts`. The steps to add or change one are in `DEVELOPMENT.md`, under
Icons.
