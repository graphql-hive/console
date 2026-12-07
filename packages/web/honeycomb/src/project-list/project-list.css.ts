import { typography, vars } from '@graphql-hive/design-tokens';
import { style } from '@vanilla-extract/css';
import { recipe } from '@vanilla-extract/recipes';
import { layered } from '../styles/layered';
import { truncate } from '../styles/truncate';
import { resetStyles } from '../styles/reset.css';

const name = { ...typography.heading, ...truncate, color: vars.text.primary } as const;

export const projectListStyles = {
  list: style([
    resetStyles.box,
    layered({ display: 'flex', flexDirection: 'column', minWidth: 0, listStyle: 'none' }),
  ]),

  row: recipe({
    base: [
      resetStyles.box,
      layered({
        position: 'relative',
        display: 'flex',
        alignItems: 'center',
        boxShadow: `inset 0 1px 0 ${vars.border.subtle}`,
      }),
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

  name: style([resetStyles.box, layered(name)]),

  // The whole row is the link's click target; the link itself stays where its text is.
  link: style([
    resetStyles.box,
    layered({
      ...name,
      outline: 0,
      textDecorationLine: 'none',
      selectors: {
        '&::after': { content: '', position: 'absolute', inset: 0 },
        '&:hover': { textDecorationLine: 'underline' },
        '&:focus-visible::after': {
          outline: `2px solid ${vars.focus.ring}`,
          outlineOffset: '2px',
          borderRadius: vars.radius.sm,
        },
      },
    }),
  ]),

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
