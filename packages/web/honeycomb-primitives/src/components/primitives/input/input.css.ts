import { typography, vars } from '@graphql-hive/design-tokens';
import { style } from '@vanilla-extract/css';
import { recipe } from '@vanilla-extract/recipes';
import { edge } from '../../../styles/edge';
import { focusRing } from '../../../styles/focus';
import { layered } from '../../../styles/layered';
import { transition } from '../../../styles/motion';
import { resetStyles } from '../../../styles/reset.css';

const invalid = '&:has([data-invalid], [aria-invalid="true"])';

export const inputStyles = {
  // The box around the control. It carries the border and the states, so a trailing icon can sit
  // inside the same outline as the text.
  field: recipe({
    base: [
      resetStyles.box,
      layered({
        ...transition('background-color', 'box-shadow'),
        display: 'flex',
        gap: vars.space[2],
        paddingInline: vars.space[3],
        borderRadius: vars.radius.md,
        background: vars.bg.surface,
        boxShadow: edge(vars.border.control),
        color: vars.text.secondary,
        outline: '2px solid transparent',
        outlineOffset: '1px',
        selectors: {
          '&:has(:focus-visible)': { outlineColor: vars.focus.ring },
          [invalid]: { boxShadow: edge(vars.status.danger) },
          '&:has([readonly])': {
            background: vars.bg.inset,
            boxShadow: edge(vars.border.default),
          },
          '&:has(:disabled)': { opacity: 0.5 },
        },
      }),
    ],
    variants: {
      lines: {
        one: layered({ alignItems: 'center', height: '2.25rem' }),
        many: layered({
          alignItems: 'flex-start',
          minHeight: '5.5rem',
          paddingBlock: vars.space[2],
        }),
      },
      size: { md: {}, sm: {} },
    },
    compoundVariants: [
      {
        variants: { lines: 'one', size: 'sm' },
        style: layered({
          height: '1.5rem',
          paddingInline: vars.space[2],
          borderRadius: vars.radius.sm,
        }),
      },
    ],
    defaultVariants: { size: 'md' },
  }),

  /** The small field's text. */
  small: style(layered({ selectors: { 'input&': typography.bodyDense } })),

  /** The code font for the value; the placeholder follows it. */
  code: {
    md: style(layered({ selectors: { 'input&': typography.code } })),
    sm: style(layered({ selectors: { 'input&': typography.codeSmall } })),
  },

  control: style([
    resetStyles.box,
    layered({
      ...typography.body,
      flex: 1,
      alignSelf: 'stretch',
      color: vars.text.primary,
      outline: 'none',
      resize: 'none',
      selectors: {
        '&::placeholder': { color: vars.text.tertiary, opacity: 1 },
        '&[readonly]': typography.code,
        '&:disabled': { cursor: 'not-allowed' },
      },
    }),
  ]),

  /** A button at the end of the field. It reaches the field's edge, so it is easy to hit. */
  action: style([
    resetStyles.box,
    layered({
      ...focusRing,
      ...transition('background-color', 'color'),
      display: 'flex',
      flex: 'none',
      alignItems: 'center',
      justifyContent: 'center',
      width: vars.space[6],
      height: vars.space[6],
      marginInlineEnd: `calc(${vars.space[1.5]} * -1)`,
      borderRadius: vars.radius.sm,
      color: vars.text.secondary,
      cursor: 'pointer',
      selectors: {
        ...focusRing.selectors,
        '&:hover, &[aria-pressed="true"]': {
          background: vars.fill.neutral,
          color: vars.text.primary,
        },
      },
    }),
  ]),
};
