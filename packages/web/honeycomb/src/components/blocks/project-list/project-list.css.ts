import { typography, vars } from '@graphql-hive/design-tokens';
import { layered } from '@graphql-hive/honeycomb-primitives/styles/layered';
import { listStyles } from '@graphql-hive/honeycomb-primitives/styles/list.css';
import { resetStyles } from '@graphql-hive/honeycomb-primitives/styles/reset.css';
import { truncate } from '@graphql-hive/honeycomb-primitives/styles/truncate';
import { style } from '@vanilla-extract/css';
import { recipe } from '@vanilla-extract/recipes';

export const projectListStyles = {
  row: recipe({
    base: [
      resetStyles.box,
      listStyles.rule.above,
      layered({ position: 'relative', display: 'flex', alignItems: 'center' }),
    ],
    variants: {
      size: {
        full: layered({ gap: vars.space[6], paddingBlock: vars.space[2] }),
        m: layered({ gap: vars.space[5], paddingBlock: vars.space[2] }),
        s: layered({ gap: vars.space[3], paddingBlock: vars.space[2.5] }),
      },
    },
  }),

  title: recipe({
    base: [
      resetStyles.box,
      layered({ display: 'flex', flexDirection: 'column', gap: vars.space[0.5], minWidth: 0 }),
    ],
    variants: {
      size: {
        full: layered({ flex: 'none', width: '20rem' }),
        m: layered({ flex: 1 }),
        s: layered({ flex: 1 }),
      },
    },
  }),

  meta: style([
    resetStyles.box,
    layered({ ...typography.bodyDense, ...truncate, color: vars.text.tertiary }),
  ]),

  trend: recipe({
    base: [resetStyles.box, layered({ display: 'flex', flex: 'none' })],
    variants: {
      size: {
        full: layered({ width: '12.5rem' }),
        m: layered({ width: '7.5rem' }),
        s: {},
      },
    },
  }),

  requests: recipe({
    base: [
      resetStyles.box,
      layered({
        ...typography.codeSmall,
        flex: 'none',
        color: vars.text.primary,
        fontVariantNumeric: 'tabular-nums',
      }),
    ],
    variants: {
      size: {
        full: layered({ width: '5rem' }),
        m: layered({ width: '3.5rem' }),
        s: {},
      },
    },
  }),

  status: recipe({
    base: [resetStyles.box, layered({ display: 'flex', flex: 'none' })],
    variants: {
      size: {
        // The state sits at the end of a full row and in a column of its own at m.
        full: layered({ marginInlineStart: 'auto' }),
        m: layered({ minWidth: '8.75rem' }),
        s: {},
      },
    },
  }),
};
