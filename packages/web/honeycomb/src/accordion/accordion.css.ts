import { typography, vars } from '@graphql-hive/design-tokens';
import { style } from '@vanilla-extract/css';
import { focusRing } from '../styles/focus';
import { layered } from '../styles/layered';
import { steadyTransition, transition } from '../styles/motion';
import * as reset from '../styles/reset.css';

export const root = style([reset.box, layered({ display: 'flex', flexDirection: 'column' })]);

export const item = style([
  reset.box,
  layered({
    // The rule sits under the content, as Figma's stroke does.
    paddingBlockEnd: '1px',
    boxShadow: `inset 0 -1px 0 ${vars.border.subtle}`,
  }),
]);

export const header = style([reset.box]);

export const trigger = style([
  reset.box,
  layered({
    ...typography.bodyDense,
    ...focusRing,
    display: 'flex',
    alignItems: 'center',
    gap: vars.space[2],
    width: '100%',
    paddingBlock: vars.space[2.5],
    color: vars.text.primary,
    textAlign: 'start',
    cursor: 'pointer',
    selectors: {
      ...focusRing.selectors,
      '&[data-disabled]': { opacity: 0.5, cursor: 'not-allowed' },
    },
  }),
]);

export const caret = style([
  reset.box,
  layered({
    ...transition('transform'),
    display: 'inline-flex',
    flex: 'none',
    selectors: {
      [`${trigger}[data-panel-open] &`]: { transform: 'rotate(90deg)' },
    },
  }),
]);

export const title = style([reset.box, layered({ flex: 1, minWidth: 0 })]);

export const meta = style([reset.box, layered({ flex: 'none', color: vars.text.secondary })]);

export const panel = style([
  reset.box,
  layered({
    ...steadyTransition('height'),
    height: 'var(--accordion-panel-height)',
    overflow: 'hidden',
    selectors: {
      '&[data-starting-style], &[data-ending-style]': { height: 0 },
    },
  }),
]);

export const content = style([
  reset.box,
  layered({ paddingBlockEnd: vars.space[2], paddingInlineStart: vars.space[6] }),
]);
