import { typography, vars } from '@graphql-hive/design-tokens';
import { style } from '@vanilla-extract/css';
import { layered } from '../styles/layered';
import * as reset from '../styles/reset.css';

export const field = style([
  reset.box,
  layered({ display: 'flex', flexDirection: 'column', gap: vars.space[1.5] }),
]);

export const label = style([
  reset.box,
  layered({ ...typography.label, color: vars.text.secondary }),
]);

export const help = style([reset.box, layered({ ...typography.help, color: vars.text.tertiary })]);

export const error = style([reset.box, layered({ ...typography.help, color: vars.status.danger })]);
