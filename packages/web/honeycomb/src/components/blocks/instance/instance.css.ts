import { typography, vars } from '@graphql-hive/design-tokens';
import { focusRing } from '@graphql-hive/honeycomb-primitives/styles/focus';
import { layered } from '@graphql-hive/honeycomb-primitives/styles/layered';
import { transition } from '@graphql-hive/honeycomb-primitives/styles/motion';
import { resetStyles } from '@graphql-hive/honeycomb-primitives/styles/reset.css';
import { style } from '@vanilla-extract/css';

export const instanceStyles = {
  /** One skeleton per stat, in the row the stats take. */
  loadingStats: style([
    resetStyles.box,
    layered({ display: 'flex', gap: vars.space[6], minWidth: 0 }),
  ]),
  loadingStat: style([resetStyles.box, layered({ flex: 1, minWidth: 0 })]),

  /** The start of an ID. Pressing it copies the whole ID. */
  id: style([
    resetStyles.box,
    layered({
      ...typography.codeSmall,
      ...focusRing,
      ...transition('color'),
      borderRadius: vars.radius.xs,
      color: vars.text.tertiary,
      cursor: 'pointer',
      selectors: {
        ...focusRing.selectors,
        '&:hover': { color: vars.text.primary },
      },
    }),
  ]),
};
