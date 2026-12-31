import { vars } from '@graphql-hive/design-tokens';
import type { StyleRule } from '@vanilla-extract/css';

/** The focus ring: 2px, 2px away from the control. Spread into a layered rule. */
export const focusRing: StyleRule = {
  outline: '2px solid transparent',
  outlineOffset: '2px',
  selectors: {
    '&:focus-visible': { outlineColor: vars.focus.ring },
  },
};

/** The focus ring drawn inside the control, for a control whose container clips what is outside it. */
export const focusRingInside: StyleRule = { ...focusRing, outlineOffset: '-2px' };
