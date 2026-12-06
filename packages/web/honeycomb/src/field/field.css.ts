import { typography, vars } from '@graphql-hive/design-tokens';
import { style } from '@vanilla-extract/css';
import { layered } from '../styles/layered';
import { resetStyles } from '../styles/reset.css';

export const field = style([
  resetStyles.box,
  layered({ display: 'flex', flexDirection: 'column', gap: vars.space[1.5] }),
]);

export const label = style([
  resetStyles.box,
  layered({ ...typography.label, color: vars.text.secondary }),
]);

export const help = style([resetStyles.box, layered({ ...typography.help, color: vars.text.tertiary })]);

export const error = style([resetStyles.box, layered({ ...typography.help, color: vars.status.danger })]);
