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
  'Surfaces/Banner': typeof import('../banner/banner.preview');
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

type ColorsInUse = { [G in ColorGroup]?: { [K in keyof (typeof vars)[G]]?: PreviewPath } };

/**
 * The preview that shows each color doing the job its description gives it. A color with no entry
 * has no component using it that way yet.
 */
export const colorsInUse: ColorsInUse = {
  accent: {
    line: 'Navigation/Tabs/Underline',
    selectedEdge: 'Floating/Menu/Rows',
    softEdge: 'Primitives/Button/Variants',
  },
  bg: {
    canvas: 'Surfaces/Card/InOneColumn',
    hover: 'Floating/Menu/Rows',
    inset: 'Forms/Input/States',
    pressed: 'Primitives/Button/Open',
    raised: 'Floating/Menu/Rows',
    selected: 'Floating/Menu/Rows',
    surface: 'Forms/Input/States',
    track: 'Forms/SegmentedControl/Sizes',
    trackThumb: 'Forms/SegmentedControl/Sizes',
  },
  border: {
    control: 'Forms/Input/States',
    default: 'Primitives/Button/Variants',
    strong: 'Forms/Toggle/States',
    subtle: 'Floating/Menu/Rows',
  },
  fill: {
    accentSoft: 'Primitives/Button/Variants',
    accentSoftHover: 'Primitives/Button/Variants',
    accentSoftPressed: 'Primitives/Button/Open',
    inverse: 'Floating/Tooltip/Playground',
    neutral: 'Labels/Tag/Tones',
    neutralPressed: 'Primitives/Button/Open',
    primary: 'Primitives/Button/Variants',
    primaryEdge: 'Primitives/Button/Variants',
    primaryHover: 'Primitives/Button/Variants',
    primaryPressed: 'Primitives/Button/Open',
  },
  focus: {
    ring: 'Primitives/Button/Variants',
  },
  kbd: {
    drop: 'Labels/Kbd/Sizes',
    edge: 'Labels/Kbd/Sizes',
    highlight: 'Labels/Kbd/Sizes',
    innerShade: 'Labels/Kbd/Sizes',
    shade: 'Labels/Kbd/Sizes',
    sheen: 'Labels/Kbd/Sizes',
    skirt: 'Labels/Kbd/Sizes',
  },
  link: {
    underline: 'Primitives/Link/Inline',
  },
  meadow: {
    borageText: 'Labels/Tag/Tones',
    borageTint: 'Labels/Tag/Tones',
    heatherText: 'Labels/Tag/Tones',
    heatherTint: 'Labels/Tag/Tones',
  },
  on: {
    accentSoft: 'Primitives/Button/Variants',
    inverse: 'Floating/Tooltip/Playground',
    primary: 'Primitives/Button/Variants',
  },
  status: {
    danger: 'Labels/Status/Tones',
    dangerBg: 'Surfaces/Banner/Tones',
    dangerEdge: 'Surfaces/Banner/Tones',
    info: 'Labels/Status/Tones',
    infoBg: 'Surfaces/Banner/Tones',
    infoEdge: 'Surfaces/Banner/Tones',
    success: 'Labels/Status/Tones',
    successBg: 'Surfaces/Banner/Tones',
    successEdge: 'Surfaces/Banner/Tones',
    warningBg: 'Surfaces/Banner/Tones',
    warningEdge: 'Surfaces/Banner/Tones',
    warningFill: 'Labels/Status/Tones',
  },
  text: {
    disabled: 'Primitives/Text/Tones',
    link: 'Primitives/Link/Inline',
    primary: 'Primitives/Text/Tones',
    secondary: 'Primitives/Text/Tones',
    tertiary: 'Primitives/Text/Tones',
  },
};
