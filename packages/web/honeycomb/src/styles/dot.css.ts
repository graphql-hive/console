import { vars } from '@graphql-hive/design-tokens';
import { style } from '@vanilla-extract/css';
import { layered } from './layered';
import { resetStyles } from './reset.css';

/** The 7px round status dot. The user gives it a background. */
const dot = style([
  resetStyles.box,
  layered({
    flex: 'none',
    width: '0.4375rem',
    height: '0.4375rem',
    borderRadius: vars.radius.full,
  }),
]);

export const dotStyles = { dot };
