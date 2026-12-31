import { vars } from '@graphql-hive/design-tokens';
import { layered } from '@graphql-hive/honeycomb-primitives/styles/layered';
import { resetStyles } from '@graphql-hive/honeycomb-primitives/styles/reset.css';
import { style, styleVariants } from '@vanilla-extract/css';

// A hairline with 16px on each side.
const between = `calc(2 * ${vars.space[4]} + 1px)`;

export const rowShellStyles = {
  columns: style([
    resetStyles.box,
    layered({
      display: 'grid',
      gridTemplateColumns: 'repeat(4, minmax(0, 1fr))',
      columnGap: between,
    }),
  ]),

  column: style([
    resetStyles.box,
    layered({
      position: 'relative',
      selectors: {
        '&:not(:first-child)::before': {
          content: '',
          position: 'absolute',
          insetBlock: 0,
          insetInlineStart: `calc(${vars.space[4]} * -1 - 1px)`,
          width: '1px',
          background: vars.border.subtle,
        },
      },
    }),
  ]),

  size: styleVariants({ s: 1, m: 2 }, span => layered({ gridColumn: `span ${span}` })),
};
