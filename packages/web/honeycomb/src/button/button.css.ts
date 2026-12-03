import { typography, vars } from '@graphql-hive/design-tokens';
import type { StyleRule } from '@vanilla-extract/css';
import { recipe } from '@vanilla-extract/recipes';
import { focusRing } from '../styles/focus';
import { layered } from '../styles/layered';
import { transition } from '../styles/motion';
import * as reset from '../styles/reset.css';

const hover = '&:hover:not([data-disabled])';
// A button stays pressed while the menu or panel it opened is showing.
const pressed = '&:active:not([data-disabled]), &[aria-expanded="true"], &[data-popup-open]';

type Fill = { rest: string; hover: string; pressed: string; edge?: string; text: string };

const fill = ({ rest, edge, text, ...states }: Fill): StyleRule =>
  layered({
    background: rest,
    color: text,
    boxShadow: edge ? `inset 0 0 0 1px ${edge}` : 'none',
    selectors: {
      [hover]: { background: states.hover },
      [pressed]: { background: states.pressed },
    },
  });

export const button = recipe({
  base: [
    reset.box,
    layered({
      ...focusRing,
      ...transition('background-color', 'color', 'box-shadow'),
      display: 'inline-flex',
      flex: 'none',
      alignItems: 'center',
      justifyContent: 'center',
      gap: vars.space[1.5],
      borderRadius: vars.radius.md,
      whiteSpace: 'nowrap',
      cursor: 'pointer',
      userSelect: 'none',
      selectors: {
        ...focusRing.selectors,
        '&[data-disabled]': { opacity: 0.5, cursor: 'not-allowed' },
      },
    }),
  ],
  variants: {
    variant: {
      primary: fill({
        rest: vars.fill.primary,
        hover: vars.fill.primaryHover,
        pressed: vars.fill.primaryPressed,
        edge: vars.fill.primaryEdge,
        text: vars.on.primary,
      }),
      soft: fill({
        rest: vars.fill.accentSoft,
        hover: vars.fill.accentSoftHover,
        pressed: vars.fill.accentSoftPressed,
        edge: vars.accent.softEdge,
        text: vars.on.accentSoft,
      }),
      secondary: fill({
        rest: vars.bg.surface,
        hover: vars.bg.hover,
        pressed: vars.bg.pressed,
        edge: vars.border.default,
        text: vars.text.primary,
      }),
      danger: fill({
        rest: vars.bg.surface,
        hover: vars.bg.hover,
        pressed: vars.bg.pressed,
        edge: vars.border.default,
        text: vars.status.danger,
      }),
      ghost: layered({
        background: 'none',
        color: vars.text.secondary,
        selectors: {
          [hover]: { background: vars.fill.neutral, color: vars.text.primary },
          [pressed]: { background: vars.fill.neutralPressed, color: vars.text.primary },
        },
      }),
    },
    size: {
      md: layered({ ...typography.control, height: '2.125rem', paddingInline: vars.space[3.5] }),
      sm: layered({
        ...typography.controlSmall,
        height: '1.75rem',
        paddingInline: vars.space[2.5],
      }),
      xs: layered({ height: '1.5rem', borderRadius: vars.radius.sm }),
    },
    iconOnly: {
      true: layered({ aspectRatio: '1', paddingInline: 0 }),
      false: {},
    },
  },
});
