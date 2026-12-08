import { vars } from '@graphql-hive/design-tokens';
import { layered } from '@graphql-hive/honeycomb-primitives/styles/layered';
import { resetStyles } from '@graphql-hive/honeycomb-primitives/styles/reset.css';
import { style, styleVariants } from '@vanilla-extract/css';

const list = [resetStyles.box, layered({ minWidth: 0, listStyle: 'none' })];

const grid = {
  display: 'grid',
  gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
  columnGap: vars.space[6],
  rowGap: vars.space[5],
} as const;

export const statGroupStyles = {
  root: style([
    resetStyles.box,
    layered({
      display: 'flex',
      flexDirection: 'column',
      gap: vars.space[4],
      minWidth: 0,
      containerType: 'inline-size',
    }),
  ]),

  list: styleVariants({
    // A row with no room for its stats side by side falls back to the grid.
    row: [
      ...list,
      layered({
        display: 'flex',
        gap: vars.space[6],
        '@container': { '(max-width: 26rem)': grid },
      }),
    ],
    grid: [...list, layered(grid)],
  }),

  cell: style([
    resetStyles.box,
    layered({
      display: 'flex',
      flex: 1,
      flexDirection: 'column',
      gap: vars.space[2],
      minWidth: 0,
    }),
  ]),
};
