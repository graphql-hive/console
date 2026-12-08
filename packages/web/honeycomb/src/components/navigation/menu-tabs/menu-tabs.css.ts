import { typography, vars } from '@graphql-hive/design-tokens';
import { style } from '@vanilla-extract/css';
import { focusRing } from '../../../styles/focus';
import { layered } from '../../../styles/layered';
import { transition } from '../../../styles/motion';
import { resetStyles } from '../../../styles/reset.css';

export const menuTabsStyles = {
  list: style([
    resetStyles.box,
    layered({ display: 'flex', alignItems: 'center', gap: vars.space[1] }),
  ]),

  tab: style([
    resetStyles.box,
    layered({
      ...typography.bodyDense,
      ...focusRing,
      ...transition('background-color', 'color'),
      display: 'flex',
      alignItems: 'center',
      gap: vars.space[1.5],
      paddingBlock: vars.space[1],
      paddingInline: vars.space[2],
      borderRadius: vars.radius.sm,
      color: vars.text.secondary,
      whiteSpace: 'nowrap',
      cursor: 'pointer',
      selectors: {
        ...focusRing.selectors,
        '&:hover': { color: vars.text.primary },
        '&[data-active]': {
          ...typography.bodyDenseStrong,
          background: vars.fill.neutral,
          color: vars.text.primary,
        },
      },
    }),
  ]),

  count: style([resetStyles.box, layered({ ...typography.help, color: vars.text.tertiary })]),
};
