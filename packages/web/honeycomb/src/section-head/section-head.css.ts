import { typography, vars } from '@graphql-hive/design-tokens';
import { createVar, fallbackVar, style, type StyleRule } from '@vanilla-extract/css';
import { layered } from '../styles/layered';
import { steadyTransition } from '../styles/motion';
import { resetStyles } from '../styles/reset.css';

/** Set to 0 by a block that shows its pencil only while it is hovered or holds the focus. */
export const editOpacity = createVar();

// A 24px button that takes 16px in the row and hangs over it by 4px on every side.
const button = {
  display: 'flex',
  flex: 'none',
  width: vars.space[6],
  margin: `calc(${vars.space[1]} * -1)`,
} as const;

// A hidden button gives its place back, with the gap before it, and fades as it does.
const hides = steadyTransition('opacity', 'visibility', 'width', 'margin');
const hidden = (gap: string): StyleRule['selectors'] => ({
  '&[data-hidden]': {
    width: 0,
    marginInline: `calc(${gap} * -1) 0`,
    overflow: 'clip',
    opacity: 0,
    visibility: 'hidden',
  },
});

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

  button: style([
    resetStyles.box,
    layered({ ...button, ...hides, selectors: hidden(vars.space[3]) }),
  ]),

  edit: style([
    resetStyles.box,
    layered({
      ...button,
      ...hides,
      opacity: fallbackVar(editOpacity, '1'),
      selectors: hidden(vars.space[1.5]),
    }),
  ]),
};
