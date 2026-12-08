import { vars } from '@graphql-hive/design-tokens';
import { layered } from '@graphql-hive/honeycomb-primitives/styles/layered';
import { resetStyles } from '@graphql-hive/honeycomb-primitives/styles/reset.css';
import { style } from '@vanilla-extract/css';

export const skeletonStyles = {
  /** The bar that stands in for a line of text while it loads. The user gives it a width and a height. */
  bar: style([
    resetStyles.box,
    layered({ borderRadius: vars.radius.xs, background: vars.bg.track }),
  ]),
};
