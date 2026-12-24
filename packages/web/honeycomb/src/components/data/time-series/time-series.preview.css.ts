import { typography, vars } from '@graphql-hive/design-tokens';
import { style } from '@vanilla-extract/css';

export const timeSeriesPreviewStyles = {
  page: style({
    display: 'grid',
    gap: vars.space[4],
    padding: vars.space[8],
    color: vars.text.primary,
  }),
  // Figma's Time series is 1172px wide and its heatmap 562px.
  series: style({ width: '73.25rem' }),
  half: style({ width: '35.125rem' }),
  squeezed: style({ width: '20rem' }),
  six: style({
    display: 'grid',
    gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
    gap: vars.space[8],
    width: '73.25rem',
  }),
  timing: style({ ...typography.codeSmall, color: vars.text.tertiary }),
};
