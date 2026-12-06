import { vars } from '@graphql-hive/design-tokens';
import { style } from '@vanilla-extract/css';
import { layered } from './layered';
import * as reset from './reset.css';

export const dotStyles = {
  /** The 7px round status dot. The user gives it a background. */
  dot: style([
    reset.box,
    layered({
      flex: 'none',
      width: '0.4375rem',
      height: '0.4375rem',
      borderRadius: vars.radius.full,
    }),
  ]),
};
