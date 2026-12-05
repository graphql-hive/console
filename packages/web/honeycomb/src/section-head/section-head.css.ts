import { typography, vars } from '@graphql-hive/design-tokens';
import { style } from '@vanilla-extract/css';
import { layered } from '../styles/layered';
import * as reset from '../styles/reset.css';

/** 18px tall whatever it holds: a count or a control hangs over the row evenly above and below. */
export const head = style([
  reset.box,
  layered({ display: 'flex', alignItems: 'center', gap: vars.space[3], height: '1.125rem' }),
]);

export const lead = style([
  reset.box,
  layered({ display: 'flex', flex: 'none', alignItems: 'center', gap: vars.space[1.5] }),
]);

export const label = style([
  reset.box,
  layered({ ...typography.overline, color: vars.text.tertiary }),
]);

export const rule = style([
  reset.box,
  layered({ flex: 1, minWidth: 0, height: '1px', background: vars.border.default }),
]);

export const meta = style([
  reset.box,
  layered({ ...typography.bodyDense, flex: 'none', color: vars.text.tertiary }),
]);

export const control = style([
  reset.box,
  layered({ display: 'flex', flex: 'none', alignItems: 'center', gap: vars.space[2] }),
]);
