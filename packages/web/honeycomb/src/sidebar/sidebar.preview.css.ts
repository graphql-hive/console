import { vars } from '@graphql-hive/design-tokens';
import { style } from '@vanilla-extract/css';

export const sidebarPreviewStyles = {
  rail: style({
    display: 'flex',
    flexDirection: 'column',
    gap: vars.space[0.5],
    width: '13rem',
  }),

  pages: style({
    display: 'flex',
    flexDirection: 'column',
    gap: vars.space[0.5],
    width: '10rem',
  }),

  pair: style({ display: 'flex', alignItems: 'flex-start', gap: vars.space[8] }),
  frame: style({ height: '100vh', maxHeight: '50.75rem' }),

  collapsedRail: style({
    display: 'flex',
    flexDirection: 'column',
    gap: vars.space[0.5],
    width: '2.25rem',
  }),
};
