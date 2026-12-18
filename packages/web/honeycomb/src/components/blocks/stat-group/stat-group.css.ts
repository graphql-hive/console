import { vars } from '@graphql-hive/design-tokens';
import { layered } from '@graphql-hive/honeycomb-primitives/styles/layered';
import { resetStyles } from '@graphql-hive/honeycomb-primitives/styles/reset.css';
import { style, styleVariants } from '@vanilla-extract/css';

const list = [resetStyles.box, layered({ minWidth: 0, listStyle: 'none' })];

const cell = [
  resetStyles.box,
  layered({ display: 'flex', flexDirection: 'column', gap: vars.space[2], minWidth: 0 }),
];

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
        '@container': { '(max-width: 26rem)': grid },
      }),
    ],
    grid: [...list, layered(grid)],
  }),

  cell: styleVariants({
    // Each stat takes the width it needs, with a rule between, so a few counts read as one group.
    row: [
      ...cell,
      layered({
        flex: 'none',
        minWidth: '6.875rem',
        paddingInlineEnd: vars.space[6],
        selectors: {
          '&:not(:first-child)': {
            paddingInlineStart: vars.space[6],
            borderInlineStart: `1px solid ${vars.border.subtle}`,
          },
        },
        '@container': {
          '(max-width: 40rem)': {
            minWidth: 0,
            paddingInlineEnd: vars.space[4],
            selectors: { '&:not(:first-child)': { paddingInlineStart: vars.space[4] } },
          },
          '(max-width: 26rem)': {
            paddingInlineEnd: 0,
            selectors: { '&:not(:first-child)': { paddingInlineStart: 0, borderInlineStart: 0 } },
          },
        },
      }),
    ],
    grid: cell,
  }),
};
