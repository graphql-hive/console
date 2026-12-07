import { typography, vars } from '@graphql-hive/design-tokens';
import { style } from '@vanilla-extract/css';
import { recipe } from '@vanilla-extract/recipes';
import { layered } from '../styles/layered';
import { truncate } from '../styles/truncate';
import { resetStyles } from '../styles/reset.css';

const summary = {
  ...typography.heading,
  ...truncate,
  maxWidth: '100%',
  color: vars.text.primary,
} as const;

export const versionListStyles = {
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
        alignItems: 'flex-start',
        selectors: {
          '&:not(:last-child)': { borderBlockEnd: `1px solid ${vars.border.subtle}` },
        },
      }),
    ],
    variants: {
      size: {
        m: layered({ gap: vars.space[5], paddingBlock: vars.space[4] }),
        s: layered({ gap: vars.space[3], paddingBlock: vars.space[2.5] }),
      },
    },
  }),

  // As wide as a seven-character hash, so the summaries line up.
  version: recipe({
    base: [
      resetStyles.box,
      layered({ ...typography.code, flex: 'none', width: '4.5rem', paddingBlockStart: '1px' }),
    ],
    variants: {
      live: {
        true: layered({ color: vars.text.primary }),
        false: layered({ color: vars.text.secondary }),
      },
    },
  }),

  body: style([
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

  summary: style([resetStyles.box, layered(summary)]),

  // The whole row is the link's click target; the link itself stays where its text is.
  link: style([
    resetStyles.box,
    layered({
      ...summary,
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
    layered({ ...typography.help, ...truncate, maxWidth: '100%', color: vars.text.tertiary }),
  ]),

  // As tall as the summary's line, so the verdict and Live sit on it.
  end: style([
    resetStyles.box,
    layered({
      display: 'flex',
      flex: 'none',
      alignItems: 'center',
      height: typography.heading.lineHeight,
    }),
  ]),

  live: style(layered({ ...typography.label, color: vars.accent.text })),
};
