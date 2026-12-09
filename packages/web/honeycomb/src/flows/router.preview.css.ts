import { typography, vars } from '@graphql-hive/design-tokens';
import { style } from '@vanilla-extract/css';

export const routerPreviewStyles = {
  // Fills foundry's full-screen canvas: the location bar, then the shell in the rest.
  frame: style({
    alignSelf: 'stretch',
    display: 'grid',
    gridTemplateRows: 'auto minmax(0, 1fr)',
    minHeight: 0,
    overflow: 'hidden',
  }),
  bar: style({
    display: 'flex',
    alignItems: 'center',
    gap: vars.space[2],
    padding: `${vars.space[1]} ${vars.space[3]}`,
    borderBlockEnd: `1px solid ${vars.border.subtle}`,
    background: vars.bg.inset,
  }),
  path: style({ ...typography.bodyDense, color: vars.text.secondary }),
};
