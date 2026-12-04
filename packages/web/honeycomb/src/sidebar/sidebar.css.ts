import { typography, vars } from '@graphql-hive/design-tokens';
import { style } from '@vanilla-extract/css';
import { focusRing } from '../styles/focus';
import { layered } from '../styles/layered';
import { transition } from '../styles/motion';
import * as reset from '../styles/reset.css';

const current = '&[aria-current]';
const hover = '&:hover:not([aria-current])';

// The current row is a raised pill; hover is a flat fill.
const rowBase = layered({
  ...focusRing,
  ...transition('background-color', 'color', 'box-shadow'),
  display: 'flex',
  alignItems: 'center',
  gap: vars.space[3],
  paddingInline: vars.space[3],
  borderRadius: vars.radius.md,
  color: vars.text.secondary,
  cursor: 'pointer',
  userSelect: 'none',
  selectors: {
    ...focusRing.selectors,
    [hover]: { background: vars.fill.neutral, color: vars.text.primary },
    [current]: {
      background: vars.bg.surface,
      boxShadow: vars.shadow.lift,
      color: vars.text.primary,
    },
  },
});

export const item = style([
  reset.box,
  rowBase,
  layered({
    ...typography.body,
    height: '2.125rem',
    selectors: {
      [current]: typography.bodyStrong,
      '&[data-collapsed]': { gap: 0, width: '2.25rem', paddingInline: vars.space[2.5] },
    },
  }),
]);

export const itemIcon = style([
  reset.box,
  layered({
    ...transition('color'),
    display: 'flex',
    flex: 'none',
    color: vars.text.tertiary,
    selectors: {
      [`${item}:hover:not([aria-current]) &`]: { color: vars.text.secondary },
      [`${item}[aria-current] &`]: { color: vars.text.primary },
    },
  }),
]);

export const itemLabel = style([
  reset.box,
  layered({
    flex: 1,
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
    selectors: {
      // Still read by assistive technology when the rail shows icons only.
      [`${item}[data-collapsed] &`]: { flex: 'none', width: 0, opacity: 0 },
    },
  }),
]);

export const itemKey = style([
  reset.box,
  layered({
    display: 'flex',
    flex: 'none',
    selectors: {
      [`${item}[data-collapsed] &`]: { display: 'none' },
    },
  }),
]);

export const pageItem = style([
  reset.box,
  rowBase,
  layered({
    ...typography.bodyDense,
    paddingBlock: vars.space[1.5],
    selectors: {
      [current]: typography.bodyDenseStrong,
    },
  }),
]);
