import { typography, vars } from '@graphql-hive/design-tokens';
import { style } from '@vanilla-extract/css';
import { focusRing } from '../../../styles/focus';
import { layered } from '../../../styles/layered';
import { steadyTransition, transition } from '../../../styles/motion';
import { resetStyles } from '../../../styles/reset.css';

const triggerBase = style([
  resetStyles.box,
  layered({
    ...typography.bodyDense,
    ...focusRing,
    display: 'flex',
    flex: 1,
    alignItems: 'center',
    minWidth: 0,
    color: vars.text.primary,
    textAlign: 'start',
    cursor: 'pointer',
    selectors: {
      ...focusRing.selectors,
      '&[data-disabled]': { opacity: 0.5, cursor: 'not-allowed' },
    },
  }),
]);

const rootBase = style([resetStyles.box, layered({ display: 'flex', flexDirection: 'column' })]);

// A striped head paints from far past the start edge, so the stripe is as wide as the tree at any
// depth. The outermost dense accordion cuts it off at its own edge.
const denseRoot = style([
  rootBase,
  layered({
    overflowX: 'clip',
    selectors: { '& &': { overflowX: 'visible' } },
  }),
]);

const headerBase = style([
  resetStyles.box,
  layered({ display: 'flex', alignItems: 'center', gap: vars.space[1] }),
]);

const caretBase = style([
  resetStyles.box,
  layered({
    ...transition('transform'),
    display: 'inline-flex',
    flex: 'none',
    justifyContent: 'center',
    selectors: {
      [`${triggerBase}[data-panel-open] &`]: { transform: 'rotate(90deg)' },
    },
  }),
]);

const panelBase = style([
  resetStyles.box,
  layered({
    ...steadyTransition('height'),
    height: 'var(--accordion-panel-height)',
    selectors: {
      '&[data-starting-style], &[data-ending-style]': { height: 0 },
    },
  }),
]);

export const accordionStyles = {
  root: { default: rootBase, dense: denseRoot },

  item: {
    default: style([
      resetStyles.box,
      layered({
        // The rule sits under the content, as Figma's stroke does.
        paddingBlockEnd: '1px',
        boxShadow: `inset 0 -1px 0 ${vars.border.subtle}`,
      }),
    ]),
    dense: style([resetStyles.box]),
  },

  // The actions sit beside the trigger, not in it: a button cannot hold a button.
  header: {
    default: headerBase,
    dense: style([
      headerBase,
      layered({
        position: 'relative',
        isolation: 'isolate',
        paddingInline: vars.space[2],
        selectors: {
          '&[data-striped]::before': {
            content: '""',
            position: 'absolute',
            zIndex: -1,
            insetBlock: 0,
            insetInlineStart: '-100vmax',
            insetInlineEnd: 0,
            background: vars.bg.inset,
          },
        },
      }),
    ]),
  },

  trigger: {
    default: style([triggerBase, layered({ gap: vars.space[2], paddingBlock: vars.space[2.5] })]),
    dense: style([triggerBase, layered({ gap: vars.space[2], minHeight: '1.875rem' })]),
  },

  caret: {
    default: caretBase,
    // As wide as Figma's 14px caret, so a child row lines up under the title.
    dense: style([caretBase, layered({ width: '0.875rem' })]),
  },

  title: style([resetStyles.box, layered({ flex: 1, minWidth: 0 })]),
  meta: style([resetStyles.box, layered({ flex: 'none', color: vars.text.secondary })]),

  panel: {
    default: style([panelBase, layered({ overflow: 'hidden' })]),
    // Cut only top and bottom, so a striped row inside still reaches the start edge.
    dense: style([panelBase, layered({ overflowX: 'visible', overflowY: 'clip' })]),
  },

  content: {
    default: style([
      resetStyles.box,
      layered({ paddingBlockEnd: vars.space[2], paddingInlineStart: vars.space[6] }),
    ]),
    // One level of a tree: the caret's width and its gap, so a row lines up with its parent's title.
    dense: style([resetStyles.box, layered({ paddingInlineStart: '1.375rem' })]),
  },
};
