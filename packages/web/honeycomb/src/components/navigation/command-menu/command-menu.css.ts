import { typography, vars } from '@graphql-hive/design-tokens';
import { layered } from '@graphql-hive/honeycomb-primitives/styles/layered';
import { resetStyles } from '@graphql-hive/honeycomb-primitives/styles/reset.css';
import { style } from '@vanilla-extract/css';

export const commandMenuStyles = {
  popup: style([
    resetStyles.box,
    layered({
      position: 'fixed',
      top: '7.5rem',
      left: '50%',
      translate: '-50% 0',
      display: 'flex',
      flexDirection: 'column',
      width: `min(47.5rem, calc(100vw - 2 * ${vars.space[4]}))`,
      maxWidth: 'none',
      maxHeight: `calc(100dvh - 7.5rem - ${vars.space[4]})`,
      transformOrigin: 'top center',
    }),
  ]),

  search: style([
    resetStyles.box,
    layered({
      display: 'flex',
      flex: 'none',
      alignItems: 'center',
      gap: vars.space[2.5],
      paddingBlock: vars.space[3.5],
      paddingInline: vars.space[4],
      borderBottom: `1px solid ${vars.border.subtle}`,
      color: vars.text.tertiary,
      cursor: 'text',
    }),
  ]),

  input: style([
    resetStyles.box,
    layered({
      ...typography.bodyLarge,
      flex: 1,
      minWidth: 0,
      outline: 0,
      color: vars.text.primary,
      caretColor: vars.accent.line,
      selectors: {
        '&::placeholder': { color: vars.text.tertiary },
      },
    }),
  ]),

  tabs: style([
    resetStyles.box,
    layered({
      display: 'flex',
      flex: 'none',
      paddingBlock: vars.space[2],
      paddingInline: vars.space[3],
      borderBottom: `1px solid ${vars.border.subtle}`,
    }),
  ]),

  resultsScroll: style(layered({ flex: 1, maxHeight: '26.5rem' })),

  results: style([
    resetStyles.box,
    layered({
      display: 'flex',
      flexDirection: 'column',
      paddingBlock: `${vars.space[1]} ${vars.space[2]}`,
      paddingInline: vars.space[2],
    }),
  ]),

  group: style([
    resetStyles.box,
    layered({ display: 'flex', flexDirection: 'column', gap: vars.space[0.5] }),
  ]),

  copied: style([
    resetStyles.box,
    layered({ display: 'flex', flex: 'none', color: vars.text.secondary }),
  ]),
};
