import { vars } from '@graphql-hive/design-tokens';
import { createVar, fallbackVar, style, styleVariants } from '@vanilla-extract/css';
import { edge } from './edge';
import { focusRing } from './focus';
import { layered } from './layered';
import { transition } from './motion';
import { resetStyles } from './reset.css';

/**
 * How a row that is a link or a button answers hover. On the canvas it lifts onto a raised
 * surface. A panel is that surface already, so it sets these to a plain fill with no edge.
 */
export const rowHover = { fill: createVar(), shadow: createVar() };

/** What every list block shares: the list itself and the hairlines between its rows. */
export const listStyles = {
  list: style([
    resetStyles.box,
    layered({ display: 'flex', flexDirection: 'column', minWidth: 0, listStyle: 'none' }),
  ]),

  /** A list block's row: what it is, then anything at its end, on one line. */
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

  /** A row's title over its quieter line, taking the room the row's end leaves. */
  rowText: style([
    resetStyles.box,
    layered({
      display: 'flex',
      flex: 1,
      flexDirection: 'column',
      alignItems: 'flex-start',
      gap: vars.space[0.5],
      minWidth: 0,
    }),
  ]),

  /** Rows set apart by space alone, with no hairline. Goes on the list beside `list`. */
  spaced: style(layered({ gap: vars.space[3.5] })),

  /**
   * A row laid out like a menu row, for a menu's RowContent. A row that is a link or a button
   * lifts on hover, and the lift hangs past the row into the block's padding. `data-selected`
   * fills it while what it opened is showing.
   */
  menuRow: style([
    resetStyles.box,
    layered({
      ...focusRing,
      position: 'relative',
      isolation: 'isolate',
      display: 'flex',
      alignItems: 'center',
      gap: vars.space[3],
      width: '100%',
      minWidth: 0,
      paddingBlock: vars.space[1.5],
      paddingInline: vars.space[2.5],
      borderRadius: vars.radius.md,
      color: vars.text.primary,
      textAlign: 'start',
      textDecorationLine: 'none',
      selectors: {
        ...focusRing.selectors,
        '&:is(a, button)': { cursor: 'pointer' },
        '&:is(a, button)::before': {
          ...transition('opacity'),
          content: '',
          position: 'absolute',
          zIndex: -1,
          insetBlock: 0,
          insetInline: `calc(-1 * ${vars.space[2]})`,
          borderRadius: vars.radius.md,
          background: fallbackVar(rowHover.fill, vars.bg.raised),
          boxShadow: fallbackVar(
            rowHover.shadow,
            `${edge(vars.border.subtle)}, ${vars.shadow.lift}`,
          ),
          opacity: 0,
        },
        '&:is(a, button):hover::before': { opacity: 1 },
        '&[data-selected]::before': {
          background: vars.bg.selected,
          boxShadow: edge(vars.accent.selectedEdge),
          opacity: 1,
        },
      },
    }),
  ]),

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
