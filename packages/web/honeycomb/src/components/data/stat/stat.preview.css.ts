import { vars } from '@graphql-hive/design-tokens';
import { style } from '@vanilla-extract/css';

export const dataPreviewStyles = {
  rows: style({ display: 'grid', gap: vars.space[8] }),
  // Figma's MetricCard is 298px wide.
  card: style({ width: '18.625rem' }),
  stretch: style({ width: '100%', maxWidth: '35rem' }),
  squeezed: style({ width: '7.5rem' }),
};
