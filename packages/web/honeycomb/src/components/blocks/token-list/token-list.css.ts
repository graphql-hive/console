import { typography, vars } from '@graphql-hive/design-tokens';
import { layered } from '@graphql-hive/honeycomb-primitives/styles/layered';
import { resetStyles } from '@graphql-hive/honeycomb-primitives/styles/reset.css';
import { style } from '@vanilla-extract/css';

export const tokenListStyles = {
  row: style([
    resetStyles.box,
    layered({
      position: 'relative',
      display: 'flex',
      alignItems: 'center',
      gap: vars.space[2],
    }),
  ]),

  name: style([resetStyles.box, layered({ display: 'flex', flex: 1, minWidth: 0 })]),

  expires: style([
    resetStyles.box,
    layered({ ...typography.bodyDense, flex: 'none', color: vars.status.warning }),
  ]),
};
