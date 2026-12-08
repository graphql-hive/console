import { typography, vars } from '@graphql-hive/design-tokens';
import { edge } from '@graphql-hive/honeycomb-primitives/styles/edge';
import { focusRing } from '@graphql-hive/honeycomb-primitives/styles/focus';
import { layered } from '@graphql-hive/honeycomb-primitives/styles/layered';
import { transition } from '@graphql-hive/honeycomb-primitives/styles/motion';
import { resetStyles } from '@graphql-hive/honeycomb-primitives/styles/reset.css';
import { style, styleVariants } from '@vanilla-extract/css';

const base = style([
  resetStyles.box,
  layered({
    display: 'flex',
    alignItems: 'flex-start',
    gap: vars.space[3],
    padding: vars.space[4],
    borderRadius: vars.radius.lg,
  }),
]);

const tile = style([
  resetStyles.box,
  layered({
    display: 'flex',
    flex: 'none',
    alignItems: 'center',
    justifyContent: 'center',
    width: '1.75rem',
    height: '1.75rem',
    borderRadius: vars.radius.sm,
  }),
]);

export const explainerStyles = {
  explainer: styleVariants({
    neutral: [base, layered({ background: vars.bg.surface, boxShadow: vars.shadow.card })],
    new: [base, layered({ background: vars.bg.selected, boxShadow: edge(vars.accent.softEdge) })],
  }),

  tile: styleVariants({
    neutral: [tile, layered({ background: vars.fill.neutral, color: vars.text.secondary })],
    new: [tile, layered({ background: vars.fill.accentSoft, color: vars.on.accentSoft })],
  }),

  content: style([
    resetStyles.box,
    layered({
      display: 'flex',
      flex: 1,
      flexDirection: 'column',
      alignItems: 'flex-start',
      gap: vars.space[1],
      minWidth: 0,
    }),
  ]),

  titleRow: style([
    resetStyles.box,
    layered({ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: vars.space[2] }),
  ]),

  title: style([resetStyles.box, layered({ ...typography.heading, color: vars.text.primary })]),

  body: style([
    resetStyles.box,
    layered({ ...typography.voiceBodyDense, alignSelf: 'stretch', color: vars.text.secondary }),
  ]),

  actions: style([
    resetStyles.box,
    layered({
      display: 'flex',
      flexWrap: 'wrap',
      alignItems: 'center',
      columnGap: vars.space[4],
      rowGap: vars.space[1],
      paddingBlockStart: vars.space[2],
    }),
  ]),

  dismiss: style([
    resetStyles.box,
    layered({
      ...focusRing,
      ...typography.link,
      ...transition('color'),
      borderRadius: vars.radius.sm,
      color: vars.text.secondary,
      cursor: 'pointer',
      selectors: {
        ...focusRing.selectors,
        '&:hover': { color: vars.text.primary },
      },
    }),
  ]),

  // A 24px button that takes 16px in the row and hangs over it by 4px on every side.
  close: style([
    resetStyles.box,
    layered({ display: 'flex', flex: 'none', margin: `calc(${vars.space[1]} * -1)` }),
  ]),
};
