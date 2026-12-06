import { vars } from '@graphql-hive/design-tokens';
import { style } from '@vanilla-extract/css';

export const dataPreviewStyles = {
  row: style({ display: 'flex', flexWrap: 'wrap', alignItems: 'flex-start', gap: vars.space[8] }),
  rows: style({ display: 'grid', gap: vars.space[8] }),
  // Figma's MetricCard is 298px wide.
  card: style({ width: '18.625rem' }),
  stretch: style({ width: '100%', maxWidth: '35rem' }),
  squeezed: style({ width: '7.5rem' }),
};
