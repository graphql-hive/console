import { typography, vars } from '@graphql-hive/design-tokens';
import { style } from '@vanilla-extract/css';
import { focusRing } from '../styles/focus';
import { layered } from '../styles/layered';
import { steadyTransition, transition } from '../styles/motion';
import { resetStyles } from '../styles/reset.css';

const root = style([resetStyles.box, layered({ display: 'flex', flexDirection: 'column' })]);

const item = style([
  resetStyles.box,
  layered({
    // The rule sits under the content, as Figma's stroke does.
    paddingBlockEnd: '1px',
    boxShadow: `inset 0 -1px 0 ${vars.border.subtle}`,
  }),
]);

const header = style([resetStyles.box]);

const trigger = style([
  resetStyles.box,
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

const caret = style([
  resetStyles.box,
  layered({
    ...transition('transform'),
    display: 'inline-flex',
    flex: 'none',
    selectors: {
      [`${trigger}[data-panel-open] &`]: { transform: 'rotate(90deg)' },
    },
  }),
]);

const title = style([resetStyles.box, layered({ flex: 1, minWidth: 0 })]);

const meta = style([resetStyles.box, layered({ flex: 'none', color: vars.text.secondary })]);

const panel = style([
  resetStyles.box,
  layered({
    ...steadyTransition('height'),
    height: 'var(--accordion-panel-height)',
    overflow: 'hidden',
    selectors: {
      '&[data-starting-style], &[data-ending-style]': { height: 0 },
    },
  }),
]);

const content = style([
  resetStyles.box,
  layered({ paddingBlockEnd: vars.space[2], paddingInlineStart: vars.space[6] }),
]);

export const accordionStyles = { root, item, header, trigger, caret, title, meta, panel, content };
