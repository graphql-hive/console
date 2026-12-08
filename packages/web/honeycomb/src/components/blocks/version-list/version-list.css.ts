import { typography, vars } from '@graphql-hive/design-tokens';
import { layered } from '@graphql-hive/honeycomb-primitives/styles/layered';
import { listStyles } from '@graphql-hive/honeycomb-primitives/styles/list.css';
import { resetStyles } from '@graphql-hive/honeycomb-primitives/styles/reset.css';
import { truncate } from '@graphql-hive/honeycomb-primitives/styles/truncate';
import { style } from '@vanilla-extract/css';
import { recipe } from '@vanilla-extract/recipes';

export const versionListStyles = {
  row: recipe({
    base: [
      resetStyles.box,
      listStyles.rule.between,
      layered({ position: 'relative', display: 'flex', alignItems: 'flex-start' }),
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
