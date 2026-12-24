import { vars } from '@graphql-hive/design-tokens';
import { style } from '@vanilla-extract/css';
import { edge } from '../../../styles/edge';
import { focusRing } from '../../../styles/focus';
import { layered } from '../../../styles/layered';
import { transition } from '../../../styles/motion';
import { resetStyles } from '../../../styles/reset.css';

const tick = style(
  layered({
    ...transition('opacity'),
    width: '1rem',
    height: '1rem',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 2,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    opacity: 0,
    selectors: {
      '&[data-checked]': { opacity: 1 },
    },
  }),
);

export const checkboxStyles = {
  checkbox: style([
    resetStyles.box,
    layered({
      ...focusRing,
      ...transition('background-color', 'box-shadow'),
      display: 'inline-flex',
      flex: 'none',
      alignItems: 'center',
      justifyContent: 'center',
      width: '1rem',
      height: '1rem',
      borderRadius: vars.radius.sm,
      background: vars.bg.surface,
      boxShadow: edge(vars.border.control),
      color: vars.on.primary,
      cursor: 'pointer',
      selectors: {
        ...focusRing.selectors,
        '&[data-checked]': {
          background: vars.fill.primary,
          boxShadow: edge(vars.fill.primaryEdge),
        },
        '&[data-disabled]': { opacity: 0.5, cursor: 'not-allowed' },
      },
    }),
  ]),

  tick,

  // The path is given a length of 1, so an offset of 1 hides it and 0 draws it in full.
  tickPath: style(
    layered({
      ...transition('stroke-dashoffset'),
      strokeDasharray: 1,
      strokeDashoffset: 1,
      selectors: {
        [`${tick}[data-checked] &`]: { strokeDashoffset: 0 },
      },
    }),
  ),
};
