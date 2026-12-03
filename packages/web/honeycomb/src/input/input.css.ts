import { typography, vars } from '@graphql-hive/design-tokens';
import { style } from '@vanilla-extract/css';
import { recipe } from '@vanilla-extract/recipes';
import { layered } from '../styles/layered';
import { transition } from '../styles/motion';
import * as reset from '../styles/reset.css';

const invalid = '&:has([data-invalid], [aria-invalid="true"])';

// The box around the control. It carries the border and the states, so a trailing icon can sit
// inside the same outline as the text.
export const field = recipe({
  base: [
    reset.box,
    layered({
      ...transition('background-color', 'box-shadow'),
      display: 'flex',
      gap: vars.space[2],
      paddingInline: vars.space[3],
      borderRadius: vars.radius.md,
      background: vars.bg.surface,
      boxShadow: `inset 0 0 0 1px ${vars.border.control}`,
      color: vars.text.secondary,
      outline: '2px solid transparent',
      outlineOffset: '1px',
      selectors: {
        '&:has(:focus-visible)': { outlineColor: vars.focus.ring },
        [invalid]: { boxShadow: `inset 0 0 0 1px ${vars.status.danger}` },
        '&:has([readonly])': {
          background: vars.bg.inset,
          boxShadow: `inset 0 0 0 1px ${vars.border.default}`,
        },
        '&:has(:disabled)': { opacity: 0.5 },
      },
    }),
  ],
  variants: {
    lines: {
      one: layered({ alignItems: 'center', height: '2.25rem' }),
      many: layered({ alignItems: 'flex-start', minHeight: '5.5rem', paddingBlock: vars.space[2] }),
    },
  },
});

export const control = style([
  reset.box,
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
]);
