import { vars } from '@graphql-hive/design-tokens';
import { edge } from '@graphql-hive/honeycomb-primitives/styles/edge';
import { layered } from '@graphql-hive/honeycomb-primitives/styles/layered';
import { resetStyles } from '@graphql-hive/honeycomb-primitives/styles/reset.css';
import { style, styleVariants } from '@vanilla-extract/css';

export const schemaSdlStyles = {
  root: style([
    resetStyles.box,
    layered({
      display: 'grid',
      gridTemplateColumns: 'minmax(0, 1fr) 23.75rem',
      // The page ends with space[20] of padding. A second row runs over it for the tray alone, so
      // the tray can reach the window's bottom and still hold at the end of the scroll.
      gridTemplateRows: `auto ${vars.space[20]}`,
      marginBlockEnd: `calc(-1 * ${vars.space[20]})`,
      alignItems: 'start',
      columnGap: vars.space[10],
    }),
  ]),

  // Loading has no lines to size it, so it keeps the height Figma draws.
  viewer: styleVariants({
    full: [resetStyles.box, layered({ gridColumn: 1, gridRow: 1, minWidth: 0 })],
    loading: [
      resetStyles.box,
      layered({ gridColumn: 1, gridRow: 1, minWidth: 0, height: '43.5rem' }),
    ],
  }),

  // Under the toolbar's row, and never taller than the page's scroller.
  tray: style([
    resetStyles.box,
    layered({
      gridColumn: 2,
      gridRow: '1 / span 2',
      position: 'sticky',
      top: vars.space[12],
      display: 'flex',
      flexDirection: 'column',
      maxHeight: `calc(100cqb - ${vars.space[12]} - ${vars.space[2]})`,
      overflow: 'hidden',
      borderRadius: vars.radius.lg,
      background: vars.bg.inset,
      selectors: {
        // The edge sits over the content, so it stays while the content scrolls under it.
        '&::after': {
          content: '',
          position: 'absolute',
          inset: 0,
          borderRadius: 'inherit',
          boxShadow: edge(vars.border.subtle),
          pointerEvents: 'none',
        },
      },
    }),
  ]),

  // Reaching either end doesn't pass the scroll on to the page.
  trayScroll: style([
    resetStyles.box,
    layered({ minHeight: 0, overflowY: 'auto', overscrollBehavior: 'contain' }),
  ]),

  empty: style([
    resetStyles.box,
    layered({
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      minHeight: '22.5rem',
    }),
  ]),
};
