import { typography, vars } from '@graphql-hive/design-tokens';
import { focusRing } from '@graphql-hive/honeycomb-primitives/styles/focus';
import { layered } from '@graphql-hive/honeycomb-primitives/styles/layered';
import { transition } from '@graphql-hive/honeycomb-primitives/styles/motion';
import { resetStyles } from '@graphql-hive/honeycomb-primitives/styles/reset.css';
import { style } from '@vanilla-extract/css';
import { recipe } from '@vanilla-extract/recipes';

const link = style([
  resetStyles.box,
  layered({
    ...focusRing,
    ...transition('color'),
    display: 'inline-flex',
    alignItems: 'center',
    gap: vars.space[1],
    borderRadius: vars.radius.sm,
    color: vars.text.tertiary,
    ...typography.link,
    cursor: 'pointer',
    selectors: {
      '&:hover': { color: vars.text.link },
      '&:focus-visible': { outlineColor: vars.focus.ring, color: vars.text.link },
    },
  }),
]);

export const blockFooterStyles = {
  // Under the content, or at the bottom of a block its grid has made taller.
  footer: style([
    resetStyles.box,
    layered({
      display: 'flex',
      marginBlockStart: 'auto',
      paddingBlockStart: vars.space[2.5],
      borderBlockStart: `1px solid ${vars.border.subtle}`,
    }),
  ]),

  link,

  icon: recipe({
    base: [resetStyles.box, layered({ display: 'inline-flex', ...transition('transform') })],
    variants: {
      moves: {
        true: layered({
          selectors: {
            [`${link}:hover &`]: { transform: `translateX(${vars.space[2]})` },
            [`${link}:focus-visible &`]: { transform: `translateX(${vars.space[2]})` },
          },
        }),
        false: {},
      },
    },
  }),
};
