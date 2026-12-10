import { typography, vars } from '@graphql-hive/design-tokens';
import { layered } from '@graphql-hive/honeycomb-primitives/styles/layered';
import { resetStyles } from '@graphql-hive/honeycomb-primitives/styles/reset.css';
import { style } from '@vanilla-extract/css';

export const metricAlertsStyles = {
  state: style([
    resetStyles.box,
    layered({ display: 'flex', flexDirection: 'column', gap: vars.space[3] }),
  ]),

  legend: style([
    resetStyles.box,
    layered({
      display: 'flex',
      flexWrap: 'wrap',
      alignItems: 'center',
      columnGap: vars.space[4],
      rowGap: vars.space[1],
      minHeight: '1.75rem',
      margin: 0,
      padding: 0,
      listStyle: 'none',
    }),
  ]),

  legendItem: style([
    resetStyles.box,
    layered({
      display: 'flex',
      alignItems: 'center',
      gap: vars.space[1.5],
      color: vars.text.secondary,
      ...typography.help,
    }),
  ]),

  swatch: style([
    resetStyles.box,
    layered({ width: '0.625rem', height: '0.125rem', flexShrink: 0 }),
  ]),

  list: style([
    resetStyles.box,
    layered({
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'flex-start',
      gap: vars.space[2.5],
    }),
  ]),

  channel: style([
    resetStyles.box,
    layered({
      display: 'flex',
      alignSelf: 'stretch',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: vars.space[3],
      minHeight: '1.5rem',
      ...typography.bodyDense,
    }),
  ]),

  channelName: style([
    resetStyles.box,
    layered({ minWidth: 0, color: vars.text.secondary, overflowWrap: 'anywhere' }),
  ]),

  channelKind: style([resetStyles.box, layered({ color: vars.text.primary, textAlign: 'end' })]),

  stretch: style([resetStyles.box, layered({ alignSelf: 'stretch' })]),
};
