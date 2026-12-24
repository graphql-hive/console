import { typography, vars } from '@graphql-hive/design-tokens';
import { layered } from '@graphql-hive/honeycomb-primitives/styles/layered';
import { listStyles } from '@graphql-hive/honeycomb-primitives/styles/list.css';
import { resetStyles } from '@graphql-hive/honeycomb-primitives/styles/reset.css';
import { style } from '@vanilla-extract/css';

export const activityListStyles = {
  list: style(layered({ gap: vars.space[2] })),

  row: style([listStyles.row, layered({ alignItems: 'start' })]),

  tile: style([
    resetStyles.box,
    layered({
      display: 'flex',
      flex: 'none',
      alignItems: 'center',
      justifyContent: 'center',
      width: vars.space[7],
      height: vars.space[7],
      borderRadius: vars.radius.full,
      background: vars.fill.neutral,
      color: vars.text.secondary,
    }),
  ]),

  text: style([listStyles.rowText, layered({ alignItems: 'stretch' })]),

  meta: style([resetStyles.box, layered({ ...typography.help, color: vars.text.tertiary })]),
};
