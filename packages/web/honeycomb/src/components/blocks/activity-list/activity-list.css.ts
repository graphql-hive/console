import { typography, vars } from '@graphql-hive/design-tokens';
import { layered } from '@graphql-hive/honeycomb-primitives/styles/layered';
import { resetStyles } from '@graphql-hive/honeycomb-primitives/styles/reset.css';
import { style } from '@vanilla-extract/css';

export const activityListStyles = {
  list: style(layered({ gap: vars.space[2] })),

  row: style([
    resetStyles.box,
    layered({
      position: 'relative',
      display: 'flex',
      alignItems: 'start',
      gap: vars.space[3],
      paddingBlock: vars.space[2.5],
    }),
  ]),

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

  text: style([
    resetStyles.box,
    layered({
      display: 'flex',
      flex: 1,
      flexDirection: 'column',
      gap: vars.space[0.5],
      minWidth: 0,
    }),
  ]),

  meta: style([resetStyles.box, layered({ ...typography.help, color: vars.text.tertiary })]),
};
