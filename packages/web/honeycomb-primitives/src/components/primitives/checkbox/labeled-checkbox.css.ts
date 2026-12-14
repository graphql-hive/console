import { typography, vars } from '@graphql-hive/design-tokens';
import { style, styleVariants } from '@vanilla-extract/css';
import { layered } from '../../../styles/layered';
import { resetStyles } from '../../../styles/reset.css';

const base = style([
  resetStyles.box,
  layered({
    display: 'inline-flex',
    alignSelf: 'start',
    alignItems: 'center',
    gap: vars.space[2],
    color: vars.text.primary,
    cursor: 'pointer',
    selectors: { '&[data-disabled]': { cursor: 'default', color: vars.text.secondary } },
  }),
]);

export const labeledCheckboxStyles = {
  label: styleVariants({
    default: [base, layered(typography.body)],
    dense: [base, layered(typography.bodyDense)],
  }),

  detail: style([resetStyles.box, layered({ ...typography.help, color: vars.text.secondary })]),

  list: style([
    resetStyles.box,
    layered({ display: 'flex', flexDirection: 'column', gap: vars.space[3], listStyle: 'none' }),
  ]),

  item: style([resetStyles.box, layered({ display: 'flex' })]),
};
