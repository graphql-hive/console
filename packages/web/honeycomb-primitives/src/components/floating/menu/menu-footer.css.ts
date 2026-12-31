import { typography, vars } from '@graphql-hive/design-tokens';
import { style } from '@vanilla-extract/css';
import { layered } from '../../../styles/layered';
import { resetStyles } from '../../../styles/reset.css';

const footerBase = style([
  resetStyles.box,
  layered({
    display: 'flex',
    alignItems: 'center',
    gap: vars.space[4],
    borderTop: `1px solid ${vars.border.subtle}`,
  }),
]);

export const menuFooterStyles = {
  footer: {
    default: style([
      footerBase,
      layered({ paddingBlock: vars.space[2.5], paddingInline: vars.space[4] }),
    ]),
    dense: style([
      footerBase,
      layered({
        paddingBlock: `${vars.space[2]} ${vars.space[0.5]}`,
        paddingInline: vars.space[1],
      }),
    ]),
  },

  spacer: style([resetStyles.box, layered({ flex: 1 })]),

  hint: style([
    resetStyles.box,
    layered({
      ...typography.help,
      display: 'inline-flex',
      alignItems: 'center',
      gap: vars.space[1],
      color: vars.text.tertiary,
      whiteSpace: 'nowrap',
    }),
  ]),
};
