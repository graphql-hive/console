import { typography, vars } from '@graphql-hive/design-tokens';
import { layered } from '@graphql-hive/honeycomb-primitives/styles/layered';
import { resetStyles } from '@graphql-hive/honeycomb-primitives/styles/reset.css';
import { style } from '@vanilla-extract/css';

export const metricAlertStyles = {
  root: style([
    resetStyles.box,
    layered({
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'flex-start',
      gap: vars.space[3.5],
      minWidth: 0,
    }),
  ]),

  timeline: style([resetStyles.box, layered({ alignSelf: 'stretch' })]),

  axis: style([
    resetStyles.box,
    layered({
      ...typography.codeSmall,
      display: 'flex',
      alignSelf: 'stretch',
      justifyContent: 'space-between',
      gap: vars.space[2],
      color: vars.text.tertiary,
    }),
  ]),
};
