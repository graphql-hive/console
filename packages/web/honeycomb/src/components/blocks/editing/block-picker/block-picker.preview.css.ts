import { vars } from '@graphql-hive/design-tokens';
import { style, styleVariants } from '@vanilla-extract/css';

const surface = {
  maxWidth: '100%',
  borderRadius: vars.radius.lg,
  background: vars.bg.raised,
  boxShadow: vars.shadow.popover,
  overflow: 'hidden',
} as const;

export const blockPickerPreviewStyles = {
  page: style({
    boxSizing: 'border-box',
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'start',
    width: '100%',
    gap: vars.space[8],
    padding: vars.space[8],
    color: vars.text.primary,
  }),
  // Stands in for the popover the picker opens in.
  surface: style(surface),
  narrow: style({ ...surface, width: '30rem' }),

  // A block at the width its size has on the dashboard, or as wide as the side allows.
  width: styleVariants({
    s: { width: '18.8125rem', maxWidth: '100%' },
    m: { width: '100%' },
    l: { width: '100%' },
    full: { width: '100%' },
  }),
};
