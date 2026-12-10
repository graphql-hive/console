import { typography, vars } from '@graphql-hive/design-tokens';
import { focusRing } from '@graphql-hive/honeycomb-primitives/styles/focus';
import { layered } from '@graphql-hive/honeycomb-primitives/styles/layered';
import { resetStyles } from '@graphql-hive/honeycomb-primitives/styles/reset.css';
import { truncate } from '@graphql-hive/honeycomb-primitives/styles/truncate';
import { style } from '@vanilla-extract/css';

const column = { display: 'flex', flexDirection: 'column' } as const;

export const projectTargetsStyles = {
  root: style([resetStyles.box, layered({ ...column, gap: vars.space[4], minWidth: 0 })]),

  search: style([resetStyles.box, layered({ width: '20rem', maxWidth: '100%' })]),

  // The trend, then the count in a column of its own width so the counts line up down the table.
  requests: style([
    resetStyles.box,
    layered({
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'end',
      gap: vars.space[3],
      height: '1.5rem',
    }),
  ]),
  requestsCount: style([
    resetStyles.box,
    layered({ ...typography.codeSmall, width: '4rem', color: vars.text.primary, textAlign: 'end' }),
  ]),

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
  // As tall as a Federation target's card, so a project of any type keeps the grid's height.
  cardContent: style([
    resetStyles.box,
    layered({
      ...column,
      gap: vars.space[2.5],
      minWidth: 0,
      minHeight: '10.75rem',
      paddingInlineEnd: vars.space[6],
    }),
  ]),
  cardName: style([
    resetStyles.box,
    layered({ ...typography.title, ...truncate, color: vars.text.primary }),
  ]),
  cardVersion: style([
    resetStyles.box,
    layered({ display: 'flex', alignItems: 'center', gap: vars.space[2], minWidth: 0 }),
  ]),
  cardHash: style([
    resetStyles.box,
    layered({ ...typography.codeSmall, flex: 'none', color: vars.text.secondary }),
  ]),
  cardLine: style([
    resetStyles.box,
    layered({ ...typography.help, ...truncate, color: vars.text.tertiary }),
  ]),
  cardStatus: style([resetStyles.box, layered({ display: 'flex', marginBlockStart: 'auto' })]),
  cardLoading: style([resetStyles.box, layered({ height: '10.75rem' })]),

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
