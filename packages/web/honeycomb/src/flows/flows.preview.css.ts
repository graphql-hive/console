import { vars } from '@graphql-hive/design-tokens';
import { style } from '@vanilla-extract/css';

const shell = style({
  display: 'flex',
  height: '100vh',
  maxHeight: '50.75rem',
});

const main = style({
  display: 'flex',
  flex: 1,
  flexDirection: 'column',
  gap: vars.space[1],
  padding: vars.space[8],
});

export const flowsPreviewStyles = { shell, main };
