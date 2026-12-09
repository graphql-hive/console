import { vars } from '@graphql-hive/design-tokens';
import { focusRing } from '@graphql-hive/honeycomb-primitives/styles/focus';
import { layered } from '@graphql-hive/honeycomb-primitives/styles/layered';
import { transition } from '@graphql-hive/honeycomb-primitives/styles/motion';
import { resetStyles } from '@graphql-hive/honeycomb-primitives/styles/reset.css';
import { style } from '@vanilla-extract/css';

const column = { display: 'flex', flexDirection: 'column', minWidth: 0 } as const;

export const activityFeedStyles = {
  root: style([resetStyles.box, layered({ ...column, gap: vars.space[4] })]),

  // The rows hang past the column by their own padding, so their icons sit on the column's edge.
  list: style([
    resetStyles.box,
    layered({
      ...column,
      gap: vars.space[0.5],
      marginInline: `calc(-1 * ${vars.space[2.5]})`,
      listStyle: 'none',
    }),
  ]),

  item: style([resetStyles.box, layered(column)]),

  row: style([
    resetStyles.box,
    layered({
      ...focusRing,
      ...transition('background-color'),
      position: 'relative',
      display: 'flex',
      alignItems: 'center',
      gap: vars.space[3],
      minWidth: 0,
      paddingBlock: vars.space[1.5],
      paddingInline: vars.space[2.5],
      borderRadius: vars.radius.md,
      color: vars.text.primary,
      textDecorationLine: 'none',
      selectors: {
        ...focusRing.selectors,
        '&:is(a)': { cursor: 'pointer' },
        '&:is(a):hover': { background: vars.bg.hover },
        '&[data-unseen]::before': {
          content: '',
          position: 'absolute',
          insetInlineStart: 0,
          insetBlock: vars.space[2],
          width: '2px',
          borderRadius: '1px',
          background: vars.accent.line,
        },
      },
    }),
  ]),
};
