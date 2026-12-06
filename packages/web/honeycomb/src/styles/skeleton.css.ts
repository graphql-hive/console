import { vars } from '@graphql-hive/design-tokens';
import { style } from '@vanilla-extract/css';
import { layered } from './layered';
import { resetStyles } from './reset.css';

export const skeletonStyles = {
  /** The bar that stands in for a line of text while it loads. The user gives it a width and a height. */
  bar: style([
    resetStyles.box,
    layered({ borderRadius: vars.radius.xs, background: vars.bg.track }),
  ]),
};
