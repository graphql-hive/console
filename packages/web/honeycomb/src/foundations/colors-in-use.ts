import type { NavPath } from 'react-foundry';
import type { vars } from '@graphql-hive/design-tokens';

type Previews = {
  'Floating/Menu': typeof import('../components/floating/menu/menu.preview');
  'Floating/Tooltip': typeof import('../components/floating/tooltip/tooltip.preview');
  'Primitives/Input': typeof import('../components/primitives/input/input.preview');
  'Primitives/SegmentedControl': typeof import('../components/primitives/segmented-control/segmented-control.preview');
  'Primitives/Toggle': typeof import('../components/primitives/toggle/toggle.preview');
  'Primitives/Kbd': typeof import('../components/primitives/kbd/kbd.preview');
  'Primitives/Status': typeof import('../components/primitives/status/status.preview');
  'Primitives/Tag': typeof import('../components/primitives/tag/tag.preview');
  'Primitives/Tabs': typeof import('../components/primitives/tabs/tabs.preview');
  'Primitives/Button': typeof import('../components/primitives/button/button.preview');
  'Primitives/Link': typeof import('../components/primitives/link/link.preview');
  'Primitives/Text': typeof import('../components/primitives/text/text.preview');
  'Primitives/Banner': typeof import('../components/primitives/banner/banner.preview');
  'Layouts/EmptyState': typeof import('../components/layouts/empty-state/empty-state.preview');
  'Primitives/Card': typeof import('../components/primitives/card/card.preview');
};

// Built from the preview modules' own exports, so renaming or removing a preview fails typecheck.
type PreviewPath = {
  [N in keyof Previews & NavPath]: `${N}/${Exclude<keyof Previews[N] & string, 'nav'>}`;
}[keyof Previews & NavPath];

type ColorGroup =
  | 'accent'
  | 'bg'
  | 'border'
  | 'chart'
  | 'diff'
  | 'fill'
  | 'focus'
  | 'kbd'
  | 'link'
  | 'meadow'
  | 'on'
  | 'status'
  | 'syntax'
  | 'text';

export type InUse = { preview: PreviewPath; look: string; highlight?: string };

type ColorsInUse = { [G in ColorGroup]?: { [K in keyof (typeof vars)[G]]?: InUse } };

const at = (preview: PreviewPath, look: string, highlight?: string): InUse => ({
  preview,
  look,
  highlight,
});

const nth = (selector: string, ...positions: number[]) =>
  positions.map(position => `${selector}:nth-child(${position})`).join(', ');

const menuRow = '[role^="menuitem"]';
const currentMenuRow = `${menuRow}[aria-current]`;
const inputBox = (input: string) => `span:has(> ${input})`;
const statusDot = (position: number) => `${nth('div > span', position)} > span`;
const banner = (position: number) => nth('[role="status"]', position);

/**
 * The preview that shows each color doing the job its description gives it, where to look once
 * there, and a selector for the elements foundry rings on arrival. A color with no entry has no
 * component using it that way yet.
 */
export const colorsInUse: ColorsInUse = {
  accent: {
    line: at(
      'Primitives/Tabs/Underline',
      'The 2px bar under the active tab.',
      '[role="tablist"] > [role="presentation"]',
    ),
    selectedEdge: at(
      'Floating/Menu/Rows',
      'The 1px edge around the "Current page" row.',
      currentMenuRow,
    ),
    softEdge: at(
      'Primitives/Button/Variants',
      'The 1px edge of the soft button.',
      nth('button', 2),
    ),
  },
  bg: {
    canvas: at('Primitives/Card/InOneColumn', 'The page behind the cards.'),
    hover: at(
      'Floating/Menu/Rows',
      'Hover any row except "Current page".',
      `${menuRow}:not([aria-current], [data-disabled])`,
    ),
    inset: at(
      'Primitives/Input/States',
      'The fill of the read-only Target ID input.',
      inputBox('input[readonly]'),
    ),
    pressed: at(
      'Primitives/Button/Open',
      'The fill of the secondary and danger buttons.',
      nth('button', 3, 5),
    ),
    raised: at('Floating/Menu/Rows', 'The surface of the open menu.', '[role="menu"]'),
    selected: at('Floating/Menu/Rows', 'The fill of the "Current page" row.', currentMenuRow),
    surface: at(
      'Primitives/Input/States',
      'The fill of every input except the read-only one.',
      inputBox('input:not([readonly])'),
    ),
    track: at(
      'Primitives/SegmentedControl/Sizes',
      'The track behind the segments.',
      '[role="group"]',
    ),
    trackThumb: at(
      'Primitives/SegmentedControl/Sizes',
      'The thumb under the selected segment.',
      '[role="group"] [aria-pressed="true"]',
    ),
  },
  border: {
    control: at(
      'Primitives/Input/States',
      'The edge of the inputs at rest, not the error or read-only one.',
      inputBox('input:not([readonly], [aria-invalid])'),
    ),
    default: at(
      'Primitives/Button/Variants',
      'The edge of the secondary and danger buttons.',
      nth('button', 3, 5),
    ),
    strong: at(
      'Primitives/Toggle/States',
      'The track of the toggle that is off.',
      '[role="switch"][aria-checked="false"]:not([data-disabled])',
    ),
    subtle: at(
      'Floating/Menu/Rows',
      'The divider lines between the groups of rows.',
      '[role="menu"] [role="separator"]',
    ),
  },
  fill: {
    accentSoft: at('Primitives/Button/Variants', 'The fill of the soft button.', nth('button', 2)),
    accentSoftHover: at('Primitives/Button/Variants', 'Hover the soft button.', nth('button', 2)),
    accentSoftPressed: at(
      'Primitives/Button/Open',
      'The fill of the soft button.',
      nth('button', 2),
    ),
    inverse: at(
      'Floating/Tooltip/Playground',
      'Hover the button: the fill of the tooltip.',
      'button',
    ),
    neutral: at('Primitives/Tag/Tones', 'The fill of the neutral tag.', nth('div > span', 1)),
    neutralPressed: at(
      'Primitives/Button/Open',
      'The fill of the ghost button and of More.',
      nth('button', 4, 6),
    ),
    primary: at('Primitives/Button/Variants', 'The fill of the primary button.', nth('button', 1)),
    primaryEdge: at(
      'Primitives/Button/Variants',
      'The 1px edge of the primary button.',
      nth('button', 1),
    ),
    primaryHover: at('Primitives/Button/Variants', 'Hover the primary button.', nth('button', 1)),
    primaryPressed: at(
      'Primitives/Button/Open',
      'The fill of the primary button.',
      nth('button', 1),
    ),
  },
  focus: {
    ring: at(
      'Primitives/Button/Variants',
      'Press Tab: the ring around the focused button.',
      nth('button', 1),
    ),
  },
  kbd: {
    drop: at('Primitives/Kbd/Sizes', 'The wider, softer shadow under each key.', 'kbd'),
    edge: at('Primitives/Kbd/Sizes', 'The outline and bottom lip of each key.', 'kbd'),
    highlight: at('Primitives/Kbd/Sizes', 'The 1px light line inside the top of each key.', 'kbd'),
    innerShade: at(
      'Primitives/Kbd/Sizes',
      'The shade rising from the bottom of each key face.',
      'kbd',
    ),
    shade: at('Primitives/Kbd/Sizes', 'The bottom of the gradient on each key face.', 'kbd'),
    sheen: at('Primitives/Kbd/Sizes', 'The top of the gradient on each key face.', 'kbd'),
    skirt: at('Primitives/Kbd/Sizes', 'The tight shadow directly under each key.', 'kbd'),
  },
  link: {
    underline: at(
      'Primitives/Link/Inline',
      'The 2px underline of "Publish one".',
      'a[href="#publish"]',
    ),
  },
  meadow: {
    borageText: at('Primitives/Tag/Tones', 'The text of the borage tag.', nth('div > span', 3)),
    borageTint: at('Primitives/Tag/Tones', 'The fill of the borage tag.', nth('div > span', 3)),
    heatherText: at('Primitives/Tag/Tones', 'The text of the heather tag.', nth('div > span', 4)),
    heatherTint: at('Primitives/Tag/Tones', 'The fill of the heather tag.', nth('div > span', 4)),
    honey: at(
      'Layouts/EmptyState/Hive',
      'The bee flying around the hive.',
      'svg > rect:last-child',
    ),
  },
  on: {
    accentSoft: at('Primitives/Button/Variants', 'The label of the soft button.', nth('button', 2)),
    inverse: at(
      'Floating/Tooltip/Playground',
      'Hover the button: the text of the tooltip.',
      'button',
    ),
    primary: at('Primitives/Button/Variants', 'The label of the primary button.', nth('button', 1)),
  },
  status: {
    danger: at('Primitives/Status/Tones', 'The dot beside "Failed".', statusDot(3)),
    dangerBg: at('Primitives/Banner/Tones', 'The fill of the danger banner.', '[role="alert"]'),
    dangerEdge: at(
      'Primitives/Banner/Tones',
      'The 1px edge of the danger banner.',
      '[role="alert"]',
    ),
    info: at('Primitives/Status/Tones', 'The dot beside "Checking".', statusDot(4)),
    infoBg: at('Primitives/Banner/Tones', 'The fill of the info banner.', banner(1)),
    infoEdge: at('Primitives/Banner/Tones', 'The 1px edge of the info banner.', banner(1)),
    success: at('Primitives/Status/Tones', 'The dot beside "Composed".', statusDot(1)),
    successBg: at('Primitives/Banner/Tones', 'The fill of the success banner.', banner(4)),
    successEdge: at('Primitives/Banner/Tones', 'The 1px edge of the success banner.', banner(4)),
    warningBg: at('Primitives/Banner/Tones', 'The fill of the warning banner.', banner(2)),
    warningEdge: at('Primitives/Banner/Tones', 'The 1px edge of the warning banner.', banner(2)),
    warningFill: at('Primitives/Status/Tones', 'The dot beside "Pending".', statusDot(2)),
  },
  text: {
    disabled: at('Primitives/Text/Tones', 'The "Disabled" line.', nth('div > span', 4)),
    link: at('Primitives/Link/Inline', 'The text of "Publish one".', 'a[href="#publish"]'),
    primary: at('Primitives/Text/Tones', 'The "Primary" line.', nth('div > span', 1)),
    secondary: at('Primitives/Text/Tones', 'The "Secondary" line.', nth('div > span', 2)),
    tertiary: at('Primitives/Text/Tones', 'The "Tertiary" line.', nth('div > span', 3)),
  },
};
