import { typography, vars } from '@graphql-hive/design-tokens';
import { style } from '@vanilla-extract/css';

export const insightsStyles = {
  controls: style({ display: 'flex', alignItems: 'center', gap: vars.space[2] }),

  // Stands in for the code viewer the app brings: Figma's CodeExcerpt spacing, no highlighting.
  code: style({
    ...typography.code,
    margin: 0,
    paddingBlock: vars.space[3],
    paddingInline: vars.space[4],
    overflowX: 'auto',
    color: vars.text.primary,
  }),
};
