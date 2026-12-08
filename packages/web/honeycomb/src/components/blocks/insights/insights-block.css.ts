import { vars } from '@graphql-hive/design-tokens';
import { layered } from '@graphql-hive/honeycomb-primitives/styles/layered';
import { style } from '@vanilla-extract/css';

export const insightsBlockStyles = {
  /** Two controls side by side in a block's head. */
  controls: style(layered({ display: 'flex', alignItems: 'center', gap: vars.space[2] })),
};
