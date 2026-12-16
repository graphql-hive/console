import type { StyleRule } from '@vanilla-extract/css';

/**
 * A 24px hit area around a smaller control's center. What is drawn keeps its size. Spread into
 * a layered rule, and spread `selectors` beside the control's own.
 */
export const targetArea = {
  position: 'relative',
  selectors: {
    '&::after': {
      content: '""',
      position: 'absolute',
      insetBlockStart: '50%',
      insetInlineStart: '50%',
      width: '1.5rem',
      height: '1.5rem',
      transform: 'translate(-50%, -50%)',
    },
  },
} satisfies StyleRule;
