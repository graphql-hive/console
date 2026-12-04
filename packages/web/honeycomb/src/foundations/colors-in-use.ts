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

export type InUse = { preview: PreviewPath; look: string };

type ColorsInUse = { [G in ColorGroup]?: { [K in keyof (typeof vars)[G]]?: InUse } };

const at = (preview: PreviewPath, look: string): InUse => ({ preview, look });

/**
 * The preview that shows each color doing the job its description gives it, and where to look
 * once there. A color with no entry has no component using it that way yet.
 */
export const colorsInUse: ColorsInUse = {
  accent: {
    line: at('Navigation/Tabs/Underline', 'The 2px bar under the active tab.'),
    selectedEdge: at('Floating/Menu/Rows', 'The 1px edge around the "Current page" row.'),
    softEdge: at('Primitives/Button/Variants', 'The 1px edge of the soft button.'),
  },
  bg: {
    canvas: at('Surfaces/Card/InOneColumn', 'The page behind the cards.'),
    hover: at('Floating/Menu/Rows', 'Hover any row except "Current page".'),
    inset: at('Forms/Input/States', 'The fill of the read-only Target ID input.'),
    pressed: at('Primitives/Button/Open', 'The fill of the secondary and danger buttons.'),
    raised: at('Floating/Menu/Rows', 'The surface of the open menu.'),
    selected: at('Floating/Menu/Rows', 'The fill of the "Current page" row.'),
    surface: at('Forms/Input/States', 'The fill of every input except the read-only one.'),
    track: at('Forms/SegmentedControl/Sizes', 'The track behind the segments.'),
    trackThumb: at('Forms/SegmentedControl/Sizes', 'The thumb under the selected segment.'),
  },
  border: {
    control: at('Forms/Input/States', 'The edge of the inputs at rest, not the error or read-only one.'),
    default: at('Primitives/Button/Variants', 'The edge of the secondary and danger buttons.'),
    strong: at('Forms/Toggle/States', 'The track of the toggle that is off.'),
    subtle: at('Floating/Menu/Rows', 'The divider lines between the groups of rows.'),
  },
  fill: {
    accentSoft: at('Primitives/Button/Variants', 'The fill of the soft button.'),
    accentSoftHover: at('Primitives/Button/Variants', 'Hover the soft button.'),
    accentSoftPressed: at('Primitives/Button/Open', 'The fill of the soft button.'),
    inverse: at('Floating/Tooltip/Playground', 'Hover the button: the fill of the tooltip.'),
    neutral: at('Labels/Tag/Tones', 'The fill of the neutral tag.'),
    neutralPressed: at('Primitives/Button/Open', 'The fill of the ghost button and of More.'),
    primary: at('Primitives/Button/Variants', 'The fill of the primary button.'),
    primaryEdge: at('Primitives/Button/Variants', 'The 1px edge of the primary button.'),
    primaryHover: at('Primitives/Button/Variants', 'Hover the primary button.'),
    primaryPressed: at('Primitives/Button/Open', 'The fill of the primary button.'),
  },
  focus: {
    ring: at('Primitives/Button/Variants', 'Press Tab: the ring around the focused button.'),
  },
  kbd: {
    drop: at('Labels/Kbd/Sizes', 'The wider, softer shadow under each key.'),
    edge: at('Labels/Kbd/Sizes', 'The outline and bottom lip of each key.'),
    highlight: at('Labels/Kbd/Sizes', 'The 1px light line inside the top of each key.'),
    innerShade: at('Labels/Kbd/Sizes', 'The shade rising from the bottom of each key face.'),
    shade: at('Labels/Kbd/Sizes', 'The bottom of the gradient on each key face.'),
    sheen: at('Labels/Kbd/Sizes', 'The top of the gradient on each key face.'),
    skirt: at('Labels/Kbd/Sizes', 'The tight shadow directly under each key.'),
  },
  link: {
    underline: at('Primitives/Link/Inline', 'The 2px underline of "Publish one".'),
  },
  meadow: {
    borageText: at('Labels/Tag/Tones', 'The text of the borage tag.'),
    borageTint: at('Labels/Tag/Tones', 'The fill of the borage tag.'),
    heatherText: at('Labels/Tag/Tones', 'The text of the heather tag.'),
    heatherTint: at('Labels/Tag/Tones', 'The fill of the heather tag.'),
  },
  on: {
    accentSoft: at('Primitives/Button/Variants', 'The label of the soft button.'),
    inverse: at('Floating/Tooltip/Playground', 'Hover the button: the text of the tooltip.'),
    primary: at('Primitives/Button/Variants', 'The label of the primary button.'),
  },
  status: {
    danger: at('Labels/Status/Tones', 'The dot beside "Failed".'),
    dangerBg: at('Feedback/Banner/Tones', 'The fill of the danger banner.'),
    dangerEdge: at('Feedback/Banner/Tones', 'The 1px edge of the danger banner.'),
    info: at('Labels/Status/Tones', 'The dot beside "Checking".'),
    infoBg: at('Feedback/Banner/Tones', 'The fill of the info banner.'),
    infoEdge: at('Feedback/Banner/Tones', 'The 1px edge of the info banner.'),
    success: at('Labels/Status/Tones', 'The dot beside "Composed".'),
    successBg: at('Feedback/Banner/Tones', 'The fill of the success banner.'),
    successEdge: at('Feedback/Banner/Tones', 'The 1px edge of the success banner.'),
    warningBg: at('Feedback/Banner/Tones', 'The fill of the warning banner.'),
    warningEdge: at('Feedback/Banner/Tones', 'The 1px edge of the warning banner.'),
    warningFill: at('Labels/Status/Tones', 'The dot beside "Pending".'),
  },
  text: {
    disabled: at('Primitives/Text/Tones', 'The "Disabled" line.'),
    link: at('Primitives/Link/Inline', 'The text of "Publish one".'),
    primary: at('Primitives/Text/Tones', 'The "Primary" line.'),
    secondary: at('Primitives/Text/Tones', 'The "Secondary" line.'),
    tertiary: at('Primitives/Text/Tones', 'The "Tertiary" line.'),
  },
};
