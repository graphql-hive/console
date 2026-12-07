import { vars } from '@graphql-hive/design-tokens';
import { style } from '@vanilla-extract/css';

export const insightsStyles = {
  // Figma holds a block's description to 760px.
  description: style({ maxWidth: '47.5rem' }),

  controls: style({ display: 'flex', alignItems: 'center', gap: vars.space[2] }),
};
