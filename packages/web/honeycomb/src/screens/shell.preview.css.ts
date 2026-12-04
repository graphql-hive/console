import { vars } from '@graphql-hive/design-tokens';
import { style } from '@vanilla-extract/css';

export const shell = style({
  display: 'flex',
  flexDirection: 'column',
  width: '100%',
  // The canvas pads previews by 2rem on each side.
  height: 'calc(100vh - 4rem)',
  background: vars.bg.canvas,
});

export const body = style({ display: 'flex', flex: 1, minHeight: 0 });

export const main = style({
  display: 'flex',
  flex: 1,
  flexDirection: 'column',
  gap: vars.space[1],
  minWidth: 0,
  padding: vars.space[8],
  overflow: 'auto',
});
