import { typography, vars } from '@graphql-hive/design-tokens';
import { style } from '@vanilla-extract/css';
import { layered } from '../../../styles/layered';
import { resetStyles } from '../../../styles/reset.css';

const rows = style([
  resetStyles.box,
  layered({ display: 'flex', flexDirection: 'column', gap: vars.space[4] }),
]);

const row = style([
  resetStyles.box,
  layered({ display: 'flex', flexDirection: 'column', gap: vars.space[1] }),
]);

const label = style([
  resetStyles.box,
  layered({ ...typography.label, color: vars.text.secondary }),
]);

const value = style([
  resetStyles.box,
  layered({ ...typography.voiceBody, color: vars.text.primary, overflowWrap: 'anywhere' }),
]);

export const reviewRowsStyles = { rows, row, label, value };
