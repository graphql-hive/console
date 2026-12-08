import { vars } from '@graphql-hive/design-tokens';
import { style } from '@vanilla-extract/css';

export const insightsStyles = {
  controls: style({ display: 'flex', alignItems: 'center', gap: vars.space[2] }),
};
