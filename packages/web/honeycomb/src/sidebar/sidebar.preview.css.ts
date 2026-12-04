import { vars } from '@graphql-hive/design-tokens';
import { style } from '@vanilla-extract/css';

export const rail = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[0.5],
  width: '13rem',
});

export const pages = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[0.5],
  width: '10rem',
});

export const pair = style({ display: 'flex', alignItems: 'flex-start', gap: vars.space[8] });

export const frame = style({ height: '100vh', maxHeight: '50.75rem' });

export const collapsedRail = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[0.5],
  width: '2.25rem',
});
