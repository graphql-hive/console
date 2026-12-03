import { vars } from '@graphql-hive/design-tokens';
import type { StyleRule } from '@vanilla-extract/css';

/**
 * Animates the named properties on the one curve, for people who haven't asked for less motion.
 * Spread into a layered rule.
 */
export const transition = (...properties: string[]): StyleRule => ({
  '@media': {
    '(prefers-reduced-motion: no-preference)': {
      transition: properties
        .map(property => `${property} ${vars.motion.duration.quick} ${vars.motion.ease.authentic}`)
        .join(', '),
    },
  },
});
