import { typography, vars } from '@graphql-hive/design-tokens';
import { style } from '@vanilla-extract/css';
import { layered } from '../../../styles/layered';
import { resetStyles } from '../../../styles/reset.css';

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
