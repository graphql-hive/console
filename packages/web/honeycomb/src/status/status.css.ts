import { typography, vars } from '@graphql-hive/design-tokens';
import { style, styleVariants } from '@vanilla-extract/css';
import { layered } from '../styles/layered';
import * as reset from '../styles/reset.css';

export const status = style([
  reset.box,
  layered({
    ...typography.bodyDense,
    display: 'inline-flex',
    alignItems: 'center',
    gap: vars.space[1.5],
    color: vars.text.primary,
    whiteSpace: 'nowrap',
  }),
]);

const dotBase = style([
  reset.box,
  layered({
    flex: 'none',
    width: '0.4375rem',
    height: '0.4375rem',
    borderRadius: vars.radius.full,
  }),
]);

export const dot = styleVariants(
  {
    success: vars.status.success,
    warning: vars.status.warning,
    danger: vars.status.danger,
    info: vars.status.info,
    neutral: vars.text.tertiary,
  },
  background => [dotBase, layered({ background })],
);
