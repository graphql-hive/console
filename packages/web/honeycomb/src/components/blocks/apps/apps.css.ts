import { typography, vars } from '@graphql-hive/design-tokens';
import { layered } from '@graphql-hive/honeycomb-primitives/styles/layered';
import { resetStyles } from '@graphql-hive/honeycomb-primitives/styles/reset.css';
import { style } from '@vanilla-extract/css';

export const appsStyles = {
  rule: style([
    resetStyles.box,
    layered({ display: 'flex', flexDirection: 'column', gap: vars.space[5], minWidth: 0 }),
  ]),

  logic: style([
    resetStyles.box,
    layered({
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'flex-start',
      gap: vars.space[1.5],
    }),
  ]),

  logicLabel: style([
    resetStyles.box,
    layered({ color: vars.text.secondary, ...typography.label }),
  ]),

  pair: style([
    resetStyles.box,
    layered({
      display: 'grid',
      gridTemplateColumns: 'repeat(2, minmax(0, 13.75rem))',
      alignItems: 'start',
      gap: vars.space[4],
    }),
  ]),

  operation: style([
    resetStyles.box,
    layered({ display: 'flex', flexDirection: 'column', gap: vars.space[3], minWidth: 0 }),
  ]),

  operationLinks: style([
    resetStyles.box,
    layered({ display: 'flex', flexWrap: 'wrap', gap: vars.space[4] }),
  ]),
};
