import { typography, vars } from '@graphql-hive/design-tokens';
import { layered } from '@graphql-hive/honeycomb-primitives/styles/layered';
import { resetStyles } from '@graphql-hive/honeycomb-primitives/styles/reset.css';
import { truncate } from '@graphql-hive/honeycomb-primitives/styles/truncate';
import { style } from '@vanilla-extract/css';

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
