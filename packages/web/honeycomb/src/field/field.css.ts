import { typography, vars } from '@graphql-hive/design-tokens';
import { style } from '@vanilla-extract/css';
import { layered } from '../styles/layered';
import { resetStyles } from '../styles/reset.css';

const field = style([
  resetStyles.box,
  layered({ display: 'flex', flexDirection: 'column', gap: vars.space[1.5] }),
]);

const label = style([
  resetStyles.box,
  layered({ ...typography.label, color: vars.text.secondary }),
]);

const help = style([resetStyles.box, layered({ ...typography.help, color: vars.text.tertiary })]);

const error = style([resetStyles.box, layered({ ...typography.help, color: vars.status.danger })]);

export const fieldStyles = { field, label, help, error };
