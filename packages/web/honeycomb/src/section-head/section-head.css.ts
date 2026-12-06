import { typography, vars } from '@graphql-hive/design-tokens';
import { style } from '@vanilla-extract/css';
import { layered } from '../styles/layered';
import { resetStyles } from '../styles/reset.css';

/** 18px tall whatever it holds: a count or a control hangs over the row evenly above and below. */
const head = style([
  resetStyles.box,
  layered({ display: 'flex', alignItems: 'center', gap: vars.space[3], height: '1.125rem' }),
]);

const lead = style([
  resetStyles.box,
  layered({ display: 'flex', flex: 'none', alignItems: 'center', gap: vars.space[1.5] }),
]);

const label = style([
  resetStyles.box,
  layered({ ...typography.overline, color: vars.text.tertiary }),
]);

const rule = style([
  resetStyles.box,
  layered({ flex: 1, minWidth: 0, height: '1px', background: vars.border.default }),
]);

const meta = style([
  resetStyles.box,
  layered({ ...typography.bodyDense, flex: 'none', color: vars.text.tertiary }),
]);

const control = style([
  resetStyles.box,
  layered({ display: 'flex', flex: 'none', alignItems: 'center', gap: vars.space[2] }),
]);

export const sectionHeadStyles = { head, lead, label, rule, meta, control };
