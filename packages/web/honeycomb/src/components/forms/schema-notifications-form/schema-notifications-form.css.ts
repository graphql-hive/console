import { typography, vars } from '@graphql-hive/design-tokens';
import { layered } from '@graphql-hive/honeycomb-primitives/styles/layered';
import { resetStyles } from '@graphql-hive/honeycomb-primitives/styles/reset.css';
import { style } from '@vanilla-extract/css';

export const schemaNotificationsFormStyles = {
  channels: style([
    resetStyles.box,
    layered({
      display: 'flex',
      flexDirection: 'column',
      gap: vars.space[3],
      listStyle: 'none',
    }),
  ]),
  channel: style([
    resetStyles.box,
    layered({
      ...typography.bodyDense,
      display: 'flex',
      alignItems: 'center',
      gap: vars.space[2],
      color: vars.text.primary,
      cursor: 'pointer',
    }),
  ]),
  note: style([resetStyles.box, layered({ color: vars.text.secondary })]),
  link: style([resetStyles.box, layered({ display: 'flex' })]),
};
