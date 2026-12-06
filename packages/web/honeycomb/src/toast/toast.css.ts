import { typography, vars } from '@graphql-hive/design-tokens';
import { style, styleVariants } from '@vanilla-extract/css';
import { edge } from '../styles/edge';
import { layered } from '../styles/layered';
import { steadyTransition } from '../styles/motion';
import { dotStyles } from '../styles/dot.css';
import { resetStyles } from '../styles/reset.css';

const gap = vars.space[2];

const viewport = style([
  resetStyles.box,
  layered({
    position: 'fixed',
    insetBlockEnd: vars.space[4],
    insetInlineEnd: vars.space[4],
    // Over a dialog's scrim: a toast can report on what a dialog just did.
    zIndex: 1,
    width: `min(22.5rem, calc(100vw - 2 * ${vars.space[4]}))`,
  }),
]);

const offset = `calc(var(--toast-swipe-movement-y, 0px) - var(--toast-offset-y, 0px) - var(--toast-index, 0) * ${gap})`;

const toast = style([
  resetStyles.box,
  layered({
    ...steadyTransition('transform', 'opacity'),
    position: 'absolute',
    insetBlockEnd: 0,
    insetInlineEnd: 0,
    width: '100%',
    borderRadius: vars.radius.lg,
    background: vars.bg.raised,
    boxShadow: `${edge(vars.border.default)}, ${vars.shadow.popover}`,
    transform: `translateX(var(--toast-swipe-movement-x, 0px)) translateY(${offset})`,
    userSelect: 'none',
    selectors: {
      '&[data-starting-style]': { opacity: 0, transform: 'translateY(100%)' },
      '&[data-ending-style], &[data-limited]': { opacity: 0 },
      // Follows the pointer during a swipe.
      '&[data-swiping]': { transition: 'none' },
      // Fills the gap to the toast above, so moving between toasts doesn't restart their timers.
      '&::after': {
        content: '""',
        position: 'absolute',
        insetInline: 0,
        insetBlockEnd: '100%',
        height: gap,
      },
    },
  }),
]);

const content = style([
  resetStyles.box,
  layered({
    display: 'flex',
    alignItems: 'flex-start',
    gap: vars.space[2.5],
    // Each side has 1px more for the edge, which Figma's stroke takes from the layout.
    paddingBlock: `calc(${vars.space[3]} + 1px)`,
    paddingInlineStart: `calc(${vars.space[3.5]} + 1px)`,
    paddingInlineEnd: `calc(${vars.space[2]} + 1px)`,
  }),
]);

// As tall as the title's line, so the dot sits on it.
const dotWrap = style([
  resetStyles.box,
  layered({
    display: 'flex',
    flex: 'none',
    alignItems: 'center',
    height: typography.voiceHeading.lineHeight,
  }),
]);

const dot = styleVariants(
  { success: vars.status.success, danger: vars.status.danger, neutral: vars.status.info },
  background => [dotStyles.dot, layered({ background })],
);

const text = style([
  resetStyles.box,
  layered({
    display: 'flex',
    flex: 1,
    flexDirection: 'column',
    gap: vars.space[0.5],
    minWidth: 0,
  }),
]);

const title = style([
  resetStyles.box,
  layered({ ...typography.voiceHeading, color: vars.text.primary }),
]);

const description = style([
  resetStyles.box,
  layered({ ...typography.voiceBodyDense, color: vars.text.secondary }),
]);

export const toastStyles = { viewport, toast, content, dotWrap, dot, text, title, description };
