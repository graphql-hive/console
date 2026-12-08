import { vars } from '@graphql-hive/design-tokens';
import { style } from '@vanilla-extract/css';
import { layered } from '../../../styles/layered';
import { resetStyles } from '../../../styles/reset.css';

export const metricChartStyles = {
  root: style([
    resetStyles.box,
    layered({ display: 'flex', flexDirection: 'column', gap: vars.space[5], minWidth: 0 }),
  ]),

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
