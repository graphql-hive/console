import { vars } from '@graphql-hive/design-tokens';
import { style } from '@vanilla-extract/css';

export const shell = style({
  display: 'flex',
  height: '100vh',
  maxHeight: '50.75rem',
});

export const main = style({
  display: 'flex',
  flex: 1,
  flexDirection: 'column',
  gap: vars.space[1],
  padding: vars.space[8],
});
