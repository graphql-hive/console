import { vars } from '@graphql-hive/design-tokens';
import { style, styleVariants } from '@vanilla-extract/css';

export const blockPreviewStyles = {
  // The width of a Wide page, so blocks take the columns they would on a screen.
  page: style({
    display: 'flex',
    flexDirection: 'column',
    gap: vars.space[12],
    width: '100%',
    maxWidth: '85rem',
    marginInline: 'auto',
    padding: vars.space[8],
    color: vars.text.primary,
  }),

  // Several blocks in one preview, one under another or side by side.
  stack: style({ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: '2rem' }),
  wrap: style({ display: 'flex', flexWrap: 'wrap', alignItems: 'flex-start', gap: '2rem' }),

  // The widths Figma draws a block's content at, with the panel's padding around it.
  width: styleVariants({
    s: { width: '19.6875rem' },
    m: { width: '40.375rem' },
    l: { width: '61.0625rem' },
    full: { width: '100%' },
  }),
};
