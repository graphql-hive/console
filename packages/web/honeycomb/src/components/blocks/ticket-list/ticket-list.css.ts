import { typography, vars } from '@graphql-hive/design-tokens';
import { style } from '@vanilla-extract/css';
import { layered } from '../../../styles/layered';
import { truncate } from '../../../styles/truncate';
import { resetStyles } from '../../../styles/reset.css';

export const ticketListStyles = {
  row: style([
    resetStyles.box,
    layered({
      position: 'relative',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'flex-start',
      gap: vars.space[0.5],
      minWidth: 0,
    }),
  ]),

  meta: style([
    resetStyles.box,
    layered({ ...typography.bodyDense, ...truncate, maxWidth: '100%', color: vars.text.tertiary }),
  ]),
};
