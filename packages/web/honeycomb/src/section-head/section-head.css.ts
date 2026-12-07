import { typography, vars } from '@graphql-hive/design-tokens';
import { createVar, fallbackVar, style } from '@vanilla-extract/css';
import { layered } from '../styles/layered';
import { transition } from '../styles/motion';
import { resetStyles } from '../styles/reset.css';

/** Set to 0 by a block that shows its pencil only while it is hovered or holds the focus. */
export const editOpacity = createVar();

// A 24px button that takes 16px in the row and hangs over it by 4px on every side.
const button = {
  display: 'flex',
  flex: 'none',
  margin: `calc(${vars.space[1]} * -1)`,
} as const;

export const sectionHeadStyles = {
  /** 18px tall whatever it holds: a count or a control hangs over the row evenly above and below. */
  head: style([
    resetStyles.box,
    layered({ display: 'flex', alignItems: 'center', gap: vars.space[3], height: '1.125rem' }),
  ]),

  lead: style([
    resetStyles.box,
    layered({ display: 'flex', flex: 'none', alignItems: 'center', gap: vars.space[1.5] }),
  ]),

  label: style([resetStyles.box, layered({ ...typography.overline, color: vars.text.tertiary })]),

  rule: style([
    resetStyles.box,
    layered({ flex: 1, minWidth: 0, height: '1px', background: vars.border.default }),
  ]),

  meta: style([
    resetStyles.box,
    layered({ ...typography.bodyDense, flex: 'none', color: vars.text.tertiary }),
  ]),

  control: style([
    resetStyles.box,
    layered({ display: 'flex', flex: 'none', alignItems: 'center', gap: vars.space[2] }),
  ]),

  button: style([resetStyles.box, layered(button)]),

  edit: style([
    resetStyles.box,
    layered({ ...button, ...transition('opacity'), opacity: fallbackVar(editOpacity, '1') }),
  ]),
};
