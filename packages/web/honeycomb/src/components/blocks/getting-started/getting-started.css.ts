import { typography, vars } from '@graphql-hive/design-tokens';
import { layered } from '@graphql-hive/honeycomb-primitives/styles/layered';
import { resetStyles } from '@graphql-hive/honeycomb-primitives/styles/reset.css';
import { style, styleVariants } from '@vanilla-extract/css';

const step = [
  resetStyles.box,
  layered({
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'flex-start',
    gap: vars.space[2],
    minWidth: 0,
    paddingInlineStart: vars.space[4],
  }),
];

export const gettingStartedStyles = {
  // Side by side while each step keeps a readable width, then onto more rows.
  steps: style([
    resetStyles.box,
    layered({
      display: 'grid',
      gridTemplateColumns: 'repeat(auto-fit, minmax(13.75rem, 1fr))',
      alignItems: 'start',
      columnGap: vars.space[10],
      rowGap: vars.space[5],
      listStyle: 'none',
    }),
  ]),

  // The edges of a MarginNote: the next step has the accent one.
  step: styleVariants({
    next: [...step, layered({ boxShadow: `inset 2px 0 0 ${vars.accent.line}` })],
    rest: [...step, layered({ boxShadow: `inset 1px 0 0 ${vars.border.default}` })],
  }),

  title: style([
    resetStyles.box,
    layered({
      ...typography.overline,
      display: 'flex',
      alignItems: 'center',
      gap: vars.space[1.5],
      color: vars.text.tertiary,
    }),
  ]),

  check: style([
    resetStyles.box,
    layered({ display: 'flex', flex: 'none', color: vars.status.success }),
  ]),

  body: styleVariants({ open: vars.text.secondary, done: vars.text.tertiary }, color => [
    resetStyles.box,
    layered({ ...typography.voiceBodyDense, color }),
  ]),
};
