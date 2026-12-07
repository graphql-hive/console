import { vars } from '@graphql-hive/design-tokens';
import { style, styleVariants } from '@vanilla-extract/css';
import { layered } from './layered';
import { resetStyles } from './reset.css';

/** What every list block shares: the list itself and the hairlines between its rows. */
export const listStyles = {
  list: style([
    resetStyles.box,
    layered({ display: 'flex', flexDirection: 'column', minWidth: 0, listStyle: 'none' }),
  ]),

  /** Rows set apart by space alone, with no hairline. Goes on the list beside `list`. */
  spaced: style(layered({ gap: vars.space[3.5] })),

  // On a row. `above` rules off every row from what is over it, the block's head included;
  // `between` only separates rows from each other.
  rule: styleVariants({
    above: [layered({ boxShadow: `inset 0 1px 0 ${vars.border.subtle}` })],
    between: [
      layered({
        selectors: {
          '&:not(:last-child)': { borderBlockEnd: `1px solid ${vars.border.subtle}` },
        },
      }),
    ],
  }),
};
