import { vars } from '@graphql-hive/design-tokens';
import { style } from '@vanilla-extract/css';
import { layered } from '../styles/layered';
import { resetStyles } from '../styles/reset.css';

const row = style([
  resetStyles.box,
  layered({ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: vars.space[2] }),
]);

const side = style([
  resetStyles.box,
  layered({ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: vars.space[2] }),
]);

const leading = side;

const trailing = style([side, layered({ marginInlineStart: 'auto' })]);

export const controlsRowStyles = { row, leading, trailing };
