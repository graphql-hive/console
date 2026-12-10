import { typography, vars } from '@graphql-hive/design-tokens';
import { layered } from '@graphql-hive/honeycomb-primitives/styles/layered';
import { resetStyles } from '@graphql-hive/honeycomb-primitives/styles/reset.css';
import { style } from '@vanilla-extract/css';

export const schemaChangesStyles = {
  list: style([resetStyles.box, layered({ listStyle: 'none', minWidth: 0 })]),

  row: style([
    resetStyles.box,
    layered({
      display: 'flex',
      alignItems: 'center',
      gap: vars.space[2],
      paddingBlock: vars.space[3],
      borderBottom: `1px solid ${vars.border.subtle}`,
      color: vars.text.tertiary,
    }),
  ]),

  coordinate: style([
    resetStyles.box,
    layered({
      ...typography.code,
      minWidth: 0,
      color: vars.text.primary,
      overflowWrap: 'anywhere',
    }),
  ]),

  change: style([
    resetStyles.box,
    layered({ ...typography.bodyDense, flex: 1, minWidth: 0, color: vars.text.secondary }),
  ]),
};
