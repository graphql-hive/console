import { vars } from '@graphql-hive/design-tokens';
import type { StyleRule } from '@vanilla-extract/css';

const animate = (duration: string, properties: string[]): StyleRule => ({
  '@media': {
    '(prefers-reduced-motion: no-preference)': {
      transition: properties
        .map(property => `${property} ${duration} ${vars.motion.ease.authentic}`)
        .join(', '),
    },
  },
});

/**
 * Animates the named properties on the one curve, for people who haven't asked for less motion.
 * Spread into a layered rule.
 */
export const transition = (...properties: string[]): StyleRule =>
  animate(vars.motion.duration.quick, properties);

/** The same for a surface that changes size or moves, such as a panel going between views. */
export const steadyTransition = (...properties: string[]): StyleRule =>
  animate(vars.motion.duration.steady, properties);
