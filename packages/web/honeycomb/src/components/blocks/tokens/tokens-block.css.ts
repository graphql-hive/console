import { typography, vars } from '@graphql-hive/design-tokens';
import { focusRing } from '@graphql-hive/honeycomb-primitives/styles/focus';
import { layered } from '@graphql-hive/honeycomb-primitives/styles/layered';
import { resetStyles } from '@graphql-hive/honeycomb-primitives/styles/reset.css';
import { style } from '@vanilla-extract/css';

export const tokensBlockStyles = {
  content: style([
    resetStyles.box,
    layered({ display: 'flex', flexDirection: 'column', gap: vars.space[3], minWidth: 0 }),
  ]),

  // A long title wraps: the list is narrow and the title is how a token is told apart.
  title: style([resetStyles.box, layered({ ...typography.bodyDense, color: vars.text.primary })]),

  open: style([
    resetStyles.box,
    layered({
      ...typography.bodyDense,
      ...focusRing,
      color: vars.text.primary,
      textAlign: 'start',
      cursor: 'pointer',
      borderRadius: vars.radius.xs,
      selectors: {
        ...focusRing.selectors,
        '&:hover': { textDecoration: 'underline' },
      },
    }),
  ]),

  quiet: style([resetStyles.box, layered({ ...typography.bodyDense, color: vars.text.secondary })]),

  note: style([resetStyles.box, layered({ ...typography.bodyDense, color: vars.text.tertiary })]),
};
