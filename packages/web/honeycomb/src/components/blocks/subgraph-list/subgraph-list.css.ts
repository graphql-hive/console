import { typography, vars } from '@graphql-hive/design-tokens';
import { layered } from '@graphql-hive/honeycomb-primitives/styles/layered';
import { listStyles } from '@graphql-hive/honeycomb-primitives/styles/list.css';
import { resetStyles } from '@graphql-hive/honeycomb-primitives/styles/reset.css';
import { truncate } from '@graphql-hive/honeycomb-primitives/styles/truncate';
import { style } from '@vanilla-extract/css';

export const subgraphListStyles = {
  row: listStyles.row,

  // Dots from the name to the time, so the eye can follow a short name across a wide block.
  leader: style([
    resetStyles.box,
    layered({
      flex: 1,
      minWidth: vars.space[4],
      height: '1px',
      backgroundImage: `linear-gradient(to right, ${vars.border.strong} 1px, transparent 1px)`,
      backgroundSize: `${vars.space[1.5]} 1px`,
    }),
  ]),

  // One width for every row, so the times line up in a column.
  meta: style([
    resetStyles.box,
    layered({
      ...typography.bodyDense,
      ...truncate,
      flex: 'none',
      width: '10.625rem',
      color: vars.text.tertiary,
    }),
  ]),
};
