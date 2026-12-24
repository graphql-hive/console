import { typography, vars } from '@graphql-hive/design-tokens';
import { style } from '@vanilla-extract/css';
import { edge } from '../../../styles/edge';
import { focusRing } from '../../../styles/focus';
import { layered } from '../../../styles/layered';
import { transition } from '../../../styles/motion';
import { resetStyles } from '../../../styles/reset.css';

export const toggleStyles = {
  toggle: style([
    resetStyles.box,
    layered({
      ...focusRing,
      ...transition('background-color', 'box-shadow'),
      display: 'inline-flex',
      flex: 'none',
      alignItems: 'center',
      width: '2.125rem',
      height: '1.25rem',
      padding: '3px',
      borderRadius: vars.radius.full,
      background: vars.border.strong,
      cursor: 'pointer',
      selectors: {
        ...focusRing.selectors,
        '&[data-checked]': {
          background: vars.fill.primary,
          boxShadow: edge(vars.fill.primaryEdge),
        },
        '&[aria-invalid="true"]': { boxShadow: edge(vars.status.danger) },
        '&[data-disabled]': { opacity: 0.5, cursor: 'not-allowed' },
      },
    }),
  ]),

  knob: style([
    resetStyles.box,
    layered({
      width: '0.875rem',
      height: '0.875rem',
      borderRadius: vars.radius.full,
      background: vars.bg.surface,
      boxShadow: vars.shadow.knob,
      ...transition('transform', 'background-color'),
      selectors: {
        // The track is 34 wide with a 3px inset each side, so the 14px knob travels 14px.
        '&[data-checked]': { transform: 'translateX(0.875rem)', background: vars.on.primary },
        '&[data-checked]:dir(rtl)': { transform: 'translateX(-0.875rem)' },
      },
    }),
  ]),

  labeled: style([
    resetStyles.box,
    layered({
      display: 'inline-flex',
      alignItems: 'center',
      gap: vars.space[2],
      cursor: 'pointer',
      selectors: {
        '&:has([data-disabled])': { cursor: 'not-allowed' },
      },
    }),
  ]),

  label: style([resetStyles.box, layered({ ...typography.bodyDense, color: vars.text.secondary })]),
};
