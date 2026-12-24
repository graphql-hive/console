import { vars } from '@graphql-hive/design-tokens';
import { layered } from '@graphql-hive/honeycomb-primitives/styles/layered';
import { resetStyles } from '@graphql-hive/honeycomb-primitives/styles/reset.css';
import { style } from '@vanilla-extract/css';

export const metricChartStyles = {
  head: style([
    resetStyles.box,
    layered({
      display: 'flex',
      flexWrap: 'wrap',
      alignItems: 'baseline',
      columnGap: vars.space[4],
      rowGap: vars.space[1],
    }),
  ]),

  status: style([resetStyles.box, layered({ display: 'flex', marginInlineStart: 'auto' })]),
};
