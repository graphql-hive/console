import { typography, vars } from '@graphql-hive/design-tokens';
import { focusRing } from '@graphql-hive/honeycomb-primitives/styles/focus';
import { layered } from '@graphql-hive/honeycomb-primitives/styles/layered';
import { resetStyles } from '@graphql-hive/honeycomb-primitives/styles/reset.css';
import { truncate } from '@graphql-hive/honeycomb-primitives/styles/truncate';
import { style } from '@vanilla-extract/css';

const column = { display: 'flex', flexDirection: 'column' } as const;

export const entityListStyles = {
  root: style([resetStyles.box, layered({ ...column, gap: vars.space[4], minWidth: 0 })]),

  // Figma draws no hover or focus for a card: the fill and the ring are stand-ins.
  card: style([
    resetStyles.box,
    layered({
      ...focusRing,
      color: 'inherit',
      textDecoration: 'none',
      cursor: 'pointer',
      selectors: {
        ...focusRing.selectors,
        '&:hover': { background: vars.bg.hover },
      },
    }),
  ]),
  cardContent: style([
    resetStyles.box,
    layered({ ...column, gap: vars.space[2.5], minWidth: 0, paddingInlineEnd: vars.space[6] }),
  ]),
  cardName: style([
    resetStyles.box,
    layered({ ...typography.title, ...truncate, color: vars.text.primary }),
  ]),
  cardLine: style([
    resetStyles.box,
    layered({ ...typography.help, ...truncate, color: vars.text.tertiary }),
  ]),

  // As tall as the table's message row, so the block keeps its height between the two views.
  noMatch: style([resetStyles.box, layered({ paddingBlock: vars.space[6] })]),

  footer: style([
    resetStyles.box,
    layered({
      display: 'flex',
      alignItems: 'center',
      gap: vars.space[4],
      padding: vars.space[3],
    }),
  ]),
  footerText: style([
    resetStyles.box,
    layered({ ...typography.bodyDense, flex: 1, minWidth: 0, color: vars.text.secondary }),
  ]),
};
