import { typography, vars } from '@graphql-hive/design-tokens';
import { style } from '@vanilla-extract/css';
import { layered } from '../../../styles/layered';
import { truncate } from '../../../styles/truncate';
import { resetStyles } from '../../../styles/reset.css';

export const subgraphListStyles = {
  row: style([
    resetStyles.box,
    layered({
      position: 'relative',
      display: 'flex',
      alignItems: 'center',
      gap: vars.space[3],
      paddingBlock: vars.space[2.5],
    }),
  ]),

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
