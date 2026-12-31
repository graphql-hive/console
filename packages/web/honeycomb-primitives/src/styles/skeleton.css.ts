import { vars } from '@graphql-hive/design-tokens';
import { keyframes, style, type StyleRule } from '@vanilla-extract/css';
import { layered } from './layered';
import { resetStyles } from './reset.css';

const fade = keyframes({ '50%': { opacity: 0.45 } }, 'skeleton-pulse');

/**
 * The slow fade of a shape that stands in for content while it loads, for people who haven't asked
 * for less motion. Spread into a layered rule.
 */
export const skeletonPulse: StyleRule = {
  '@media': {
    '(prefers-reduced-motion: no-preference)': {
      animation: `${fade} 1.6s ease-in-out infinite`,
    },
  },
};

export const skeletonStyles = {
  /** The bar that stands in for a line of text while it loads. The user gives it a width and a height. */
  bar: style([
    resetStyles.box,
    layered({ borderRadius: vars.radius.xs, background: vars.bg.track, ...skeletonPulse }),
  ]),
};
