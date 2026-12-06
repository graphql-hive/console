import { vars } from '@graphql-hive/design-tokens';
import { style } from '@vanilla-extract/css';

export const flowsPreviewStyles = {
  shell: style({
    display: 'flex',
    height: '100vh',
    maxHeight: '50.75rem',
  }),

  main: style({
    display: 'flex',
    flex: 1,
    flexDirection: 'column',
    gap: vars.space[1],
    padding: vars.space[8],
  }),

  step: style({
    display: 'flex',
    flexDirection: 'column',
    gap: vars.space[3],
    outline: 0,
  }),
};
