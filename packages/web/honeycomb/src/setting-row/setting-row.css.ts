import { typography, vars } from '@graphql-hive/design-tokens';
import { style } from '@vanilla-extract/css';
import { layered } from '../styles/layered';
import { resetStyles } from '../styles/reset.css';
import * as base from '../toggle/toggle.css';

export const row = style([
  resetStyles.box,
  layered({
    display: 'flex',
    alignItems: 'center',
    gap: vars.space[3],
    paddingBlockStart: vars.space[3],
    // The rule sits under the padding, as Figma's stroke does.
    paddingBlockEnd: `calc(${vars.space[3]} + 1px)`,
    boxShadow: `inset 0 -1px 0 ${vars.border.subtle}`,
    cursor: 'pointer',
    selectors: {
      '&[data-disabled]': { opacity: 0.5, cursor: 'not-allowed' },
    },
  }),
]);

export const text = style([
  resetStyles.box,
  layered({ display: 'flex', flexDirection: 'column', flex: 1, minWidth: 0 }),
]);

export const title = style([
  resetStyles.box,
  layered({ ...typography.bodyStrong, color: vars.text.primary }),
]);

export const description = style([
  resetStyles.box,
  layered({ ...typography.voiceBodyDense, color: vars.text.secondary }),
]);

export const toggle = style([
  base.toggle,
  layered({
    selectors: {
      // The row already dims as a whole.
      '&[data-disabled]': { opacity: 1 },
    },
  }),
]);
