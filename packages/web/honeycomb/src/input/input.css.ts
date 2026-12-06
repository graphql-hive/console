import { typography, vars } from '@graphql-hive/design-tokens';
import { style } from '@vanilla-extract/css';
import { recipe } from '@vanilla-extract/recipes';
import { edge } from '../styles/edge';
import { layered } from '../styles/layered';
import { transition } from '../styles/motion';
import { resetStyles } from '../styles/reset.css';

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
    },
  }),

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
};
