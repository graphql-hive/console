import { typography, vars } from '@graphql-hive/design-tokens';
import { style } from '@vanilla-extract/css';
import { layered } from '../styles/layered';
import { steadyTransition } from '../styles/motion';
import { resetStyles } from '../styles/reset.css';

/** Goes on a block, so a quiet menu button in its head shows only while the block is in use. */
export const revealScope = style({});

// A 24px button that takes 16px in the row and hangs over it by 4px on every side.
const button = {
  display: 'flex',
  flex: 'none',
  width: vars.space[6],
  margin: `calc(${vars.space[1]} * -1)`,
} as const;

// A button out of sight gives its place back, with the gap before it, and fades as it does.
const away = {
  width: 0,
  marginInline: `calc(${vars.space[3]} * -1) 0`,
  overflow: 'clip',
  opacity: 0,
} as const;
// Focus only counts when it shows a ring: a menu closed with the pointer hands the focus back to
// its button, and that alone should not hold the button in sight.
const idle = `${revealScope}:not(:hover, :has(:focus-visible), :has([aria-expanded="true"]))`;

export const sectionHeadStyles = {
  /** 18px tall whatever it holds: a count or a control hangs over the row evenly above and below. */
  head: style([
    resetStyles.box,
    layered({ display: 'flex', alignItems: 'center', gap: vars.space[3], height: '1.125rem' }),
  ]),

  lead: style([
    resetStyles.box,
    layered({ display: 'flex', flex: 'none', alignItems: 'center', gap: vars.space[1.5] }),
  ]),

  label: style([resetStyles.box, layered({ ...typography.overline, color: vars.text.tertiary })]),

  rule: style([
    resetStyles.box,
    layered({ flex: 1, minWidth: 0, height: '1px', background: vars.border.default }),
  ]),

  meta: style([
    resetStyles.box,
    layered({ ...typography.bodyDense, flex: 'none', color: vars.text.tertiary }),
  ]),

  control: style([
    resetStyles.box,
    layered({ display: 'flex', flex: 'none', alignItems: 'center', gap: vars.space[2] }),
  ]),

  // A quiet button stays in reach of the keyboard while it is out of sight: focus brings it in.
  button: style([
    resetStyles.box,
    layered({
      ...button,
      selectors: { '&[data-hidden]': { ...away, visibility: 'hidden' } },
      '@media': {
        ...steadyTransition('opacity', 'visibility', 'width', 'margin')['@media'],
        // It waits a beat before going, so the moment between a menu closing and the focus coming
        // back doesn't send it out and in again.
        '(hover: hover)': {
          selectors: {
            [`${idle} &[data-quiet]`]: { ...away, transitionDelay: vars.motion.duration.steady },
          },
        },
      },
    }),
  ]),
};
