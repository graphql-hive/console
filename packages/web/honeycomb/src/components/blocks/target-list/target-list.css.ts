import { typography, vars } from '@graphql-hive/design-tokens';
import { rowTitleInsetEnd } from '@graphql-hive/honeycomb-primitives/components/primitives/link/row-title.css';
import { layered } from '@graphql-hive/honeycomb-primitives/styles/layered';
import { resetStyles } from '@graphql-hive/honeycomb-primitives/styles/reset.css';
import { truncate } from '@graphql-hive/honeycomb-primitives/styles/truncate';
import { style } from '@vanilla-extract/css';
import { recipe } from '@vanilla-extract/recipes';

export const targetListStyles = {
  root: style([
    resetStyles.box,
    layered({ display: 'flex', flexDirection: 'column', gap: vars.space[4], minWidth: 0 }),
  ]),

  list: recipe({
    base: [resetStyles.box, layered({ display: 'flex', minWidth: 0, listStyle: 'none' })],
    variants: {
      size: {
        m: {},
        s: layered({ flexDirection: 'column', gap: vars.space[4] }),
      },
    },
  }),

  item: recipe({
    base: [
      resetStyles.box,
      layered({
        position: 'relative',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'flex-start',
        minWidth: 0,
        paddingInlineEnd: vars.space[6],
        // The link's click target stops where the target's own content does.
        vars: { [rowTitleInsetEnd]: vars.space[6] },
      }),
    ],
    variants: {
      size: {
        m: layered({ flex: 1, gap: vars.space[2.5] }),
        s: layered({ gap: vars.space[1] }),
      },
    },
  }),

  rail: style([
    resetStyles.box,
    layered({ display: 'flex', alignItems: 'center', alignSelf: 'stretch' }),
  ]),

  dot: recipe({
    base: [
      resetStyles.box,
      layered({ flex: 'none', width: '0.75rem', height: '0.75rem', borderRadius: '50%' }),
    ],
    variants: {
      filled: {
        true: layered({ background: vars.accent.line }),
        false: layered({
          background: vars.bg.canvas,
          boxShadow: `inset 0 0 0 2px ${vars.border.strong}`,
        }),
      },
    },
  }),

  line: style([
    resetStyles.box,
    layered({ flex: 1, height: '2px', background: vars.border.default }),
  ]),

  version: style([
    resetStyles.box,
    layered({
      display: 'flex',
      alignItems: 'center',
      gap: vars.space[2],
      maxWidth: '100%',
      minWidth: 0,
    }),
  ]),

  graphs: style([
    resetStyles.box,
    layered({ display: 'flex', gap: vars.space[1.5], maxWidth: '100%', minWidth: 0 }),
  ]),

  code: style([
    resetStyles.box,
    layered({ ...typography.codeSmall, ...truncate, color: vars.text.secondary }),
  ]),

  // The hash keeps its width; what follows it gives way.
  hash: style([
    resetStyles.box,
    layered({ ...typography.codeSmall, flex: 'none', color: vars.text.secondary }),
  ]),

  quiet: style([
    resetStyles.box,
    layered({ ...typography.help, ...truncate, maxWidth: '100%', color: vars.text.tertiary }),
  ]),

  count: style([
    resetStyles.box,
    layered({ ...typography.help, flex: 'none', color: vars.text.tertiary }),
  ]),

  note: style([
    resetStyles.box,
    layered({
      ...typography.bodyDense,
      display: 'flex',
      flexWrap: 'wrap',
      alignItems: 'baseline',
      columnGap: vars.space[1],
      color: vars.text.secondary,
    }),
  ]),
};
