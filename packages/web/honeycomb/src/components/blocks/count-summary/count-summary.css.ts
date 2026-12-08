import { typography, vars } from '@graphql-hive/design-tokens';
import { layered } from '@graphql-hive/honeycomb-primitives/styles/layered';
import { resetStyles } from '@graphql-hive/honeycomb-primitives/styles/reset.css';
import { style, styleVariants } from '@vanilla-extract/css';

const example = [resetStyles.box, layered(typography.codeSmall)];

export const countSummaryStyles = {
  root: styleVariants({
    inline: [
      resetStyles.box,
      layered({ display: 'flex', alignItems: 'flex-start', gap: vars.space[6], minWidth: 0 }),
    ],
    stacked: [
      resetStyles.box,
      layered({ display: 'flex', flexDirection: 'column', gap: vars.space[2], minWidth: 0 }),
    ],
  }),

  count: style([
    resetStyles.box,
    layered({ ...typography.displayHero, flex: 'none', color: vars.text.primary }),
  ]),

  body: style([
    resetStyles.box,
    layered({ display: 'flex', flex: 1, flexDirection: 'column', gap: vars.space[2], minWidth: 0 }),
  ]),

  sentence: style([
    resetStyles.box,
    layered({ ...typography.voiceLede, color: vars.text.secondary }),
  ]),

  examples: style([
    resetStyles.box,
    layered({
      display: 'flex',
      flexWrap: 'wrap',
      columnGap: vars.space[3],
      rowGap: vars.space[1],
      listStyle: 'none',
    }),
  ]),

  example: style([...example, layered({ color: vars.text.secondary, overflowWrap: 'anywhere' })]),
  more: style([...example, layered({ color: vars.text.tertiary })]),
};
