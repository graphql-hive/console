import { vars } from '@graphql-hive/design-tokens';
import { style } from '@vanilla-extract/css';
import { layered } from './layered';
import { resetStyles } from './reset.css';

/** The bar that stands in for a line of text while it loads. The user gives it a width and a height. */
const bar = style([
  resetStyles.box,
  layered({ borderRadius: vars.radius.xs, background: vars.bg.track }),
]);

export const skeletonStyles = { bar };
