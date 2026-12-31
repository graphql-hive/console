import { typography, vars } from '@graphql-hive/design-tokens';
import { edge } from '@graphql-hive/honeycomb-primitives/styles/edge';
import { style } from '@vanilla-extract/css';

export const scrollAreaPreviewStyles = {
  box: style({
    width: '20rem',
    borderRadius: vars.radius.lg,
    background: vars.bg.surface,
    boxShadow: edge(vars.border.default),
  }),
  fixed: style({ height: '15rem' }),
  line: style({
    ...typography.bodyDense,
    padding: `${vars.space[2]} ${vars.space[3]}`,
    color: vars.text.primary,
    whiteSpace: 'nowrap',
  }),
  wideLine: style({ width: '45rem' }),
};
