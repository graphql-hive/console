import { vars } from '@graphql-hive/design-tokens';
import { style } from '@vanilla-extract/css';

export const menuPreviewStyles = {
  // A still copy of the panel surface, so the whole panel shows without opening a popover.
  panel: style({
    width: '22rem',
    borderRadius: vars.radius.lg,
    background: vars.bg.raised,
    boxShadow: vars.shadow.popover,
    overflow: 'hidden',
  }),

  form: style({
    display: 'flex',
    flexDirection: 'column',
    gap: vars.space[2],
    width: '16rem',
    padding: vars.space[1.5],
  }),

  body: style({
    display: 'flex',
    flexDirection: 'column',
    gap: vars.space[0.5],
    padding: vars.space[2],
  }),
};
