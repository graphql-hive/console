import type { NavPath } from 'react-foundry';
import type { vars } from '@graphql-hive/design-tokens';

type Previews = {
  'Floating/Menu': typeof import('../menu/menu.preview');
  'Floating/Tooltip': typeof import('../tooltip/tooltip.preview');
  'Forms/Input': typeof import('../input/input.preview');
  'Forms/SegmentedControl': typeof import('../segmented-control/segmented-control.preview');
  'Forms/Toggle': typeof import('../toggle/toggle.preview');
  'Labels/Kbd': typeof import('../kbd/kbd.preview');
  'Labels/Status': typeof import('../status/status.preview');
  'Labels/Tag': typeof import('../tag/tag.preview');
  'Navigation/Tabs': typeof import('../tabs/tabs.preview');
  'Primitives/Button': typeof import('../button/button.preview');
  'Primitives/Link': typeof import('../link/link.preview');
  'Primitives/Text': typeof import('../text/text.preview');
  'Feedback/Banner': typeof import('../banner/banner.preview');
  'Feedback/EmptyState': typeof import('../empty-state/empty-state.preview');
  'Surfaces/Card': typeof import('../card/card.preview');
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
      'Navigation/Tabs/Underline',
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
    canvas: at('Surfaces/Card/InOneColumn', 'The page behind the cards.'),
    hover: at(
      'Floating/Menu/Rows',
      'Hover any row except "Current page".',
      `${menuRow}:not([aria-current], [data-disabled])`,
    ),
    inset: at(
      'Forms/Input/States',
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
      'Forms/Input/States',
      'The fill of every input except the read-only one.',
      inputBox('input:not([readonly])'),
    ),
    track: at('Forms/SegmentedControl/Sizes', 'The track behind the segments.', '[role="group"]'),
    trackThumb: at(
      'Forms/SegmentedControl/Sizes',
      'The thumb under the selected segment.',
      '[role="group"] [aria-pressed="true"]',
    ),
  },
  border: {
    control: at(
      'Forms/Input/States',
      'The edge of the inputs at rest, not the error or read-only one.',
      inputBox('input:not([readonly], [aria-invalid])'),
    ),
    default: at(
      'Primitives/Button/Variants',
      'The edge of the secondary and danger buttons.',
      nth('button', 3, 5),
    ),
    strong: at(
      'Forms/Toggle/States',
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
    neutral: at('Labels/Tag/Tones', 'The fill of the neutral tag.', nth('div > span', 1)),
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
    drop: at('Labels/Kbd/Sizes', 'The wider, softer shadow under each key.', 'kbd'),
    edge: at('Labels/Kbd/Sizes', 'The outline and bottom lip of each key.', 'kbd'),
    highlight: at('Labels/Kbd/Sizes', 'The 1px light line inside the top of each key.', 'kbd'),
    innerShade: at('Labels/Kbd/Sizes', 'The shade rising from the bottom of each key face.', 'kbd'),
    shade: at('Labels/Kbd/Sizes', 'The bottom of the gradient on each key face.', 'kbd'),
    sheen: at('Labels/Kbd/Sizes', 'The top of the gradient on each key face.', 'kbd'),
    skirt: at('Labels/Kbd/Sizes', 'The tight shadow directly under each key.', 'kbd'),
  },
  link: {
    underline: at(
      'Primitives/Link/Inline',
      'The 2px underline of "Publish one".',
      'a[href="#publish"]',
    ),
  },
  meadow: {
    borageText: at('Labels/Tag/Tones', 'The text of the borage tag.', nth('div > span', 3)),
    borageTint: at('Labels/Tag/Tones', 'The fill of the borage tag.', nth('div > span', 3)),
    heatherText: at('Labels/Tag/Tones', 'The text of the heather tag.', nth('div > span', 4)),
    heatherTint: at('Labels/Tag/Tones', 'The fill of the heather tag.', nth('div > span', 4)),
    honey: at(
      'Feedback/EmptyState/Hive',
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
    danger: at('Labels/Status/Tones', 'The dot beside "Failed".', statusDot(3)),
    dangerBg: at('Feedback/Banner/Tones', 'The fill of the danger banner.', '[role="alert"]'),
    dangerEdge: at('Feedback/Banner/Tones', 'The 1px edge of the danger banner.', '[role="alert"]'),
    info: at('Labels/Status/Tones', 'The dot beside "Checking".', statusDot(4)),
    infoBg: at('Feedback/Banner/Tones', 'The fill of the info banner.', banner(1)),
    infoEdge: at('Feedback/Banner/Tones', 'The 1px edge of the info banner.', banner(1)),
    success: at('Labels/Status/Tones', 'The dot beside "Composed".', statusDot(1)),
    successBg: at('Feedback/Banner/Tones', 'The fill of the success banner.', banner(4)),
    successEdge: at('Feedback/Banner/Tones', 'The 1px edge of the success banner.', banner(4)),
    warningBg: at('Feedback/Banner/Tones', 'The fill of the warning banner.', banner(2)),
    warningEdge: at('Feedback/Banner/Tones', 'The 1px edge of the warning banner.', banner(2)),
    warningFill: at('Labels/Status/Tones', 'The dot beside "Pending".', statusDot(2)),
  },
  text: {
    disabled: at('Primitives/Text/Tones', 'The "Disabled" line.', nth('div > span', 4)),
    link: at('Primitives/Link/Inline', 'The text of "Publish one".', 'a[href="#publish"]'),
    primary: at('Primitives/Text/Tones', 'The "Primary" line.', nth('div > span', 1)),
    secondary: at('Primitives/Text/Tones', 'The "Secondary" line.', nth('div > span', 2)),
    tertiary: at('Primitives/Text/Tones', 'The "Tertiary" line.', nth('div > span', 3)),
  },
};
