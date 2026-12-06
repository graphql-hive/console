import { typography, vars } from '@graphql-hive/design-tokens';
import { style } from '@vanilla-extract/css';
import { layered } from '../styles/layered';
import { resetStyles } from '../styles/reset.css';
import { toggleStyles } from '../toggle/toggle.css';

const row = style([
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

const text = style([
  resetStyles.box,
  layered({ display: 'flex', flexDirection: 'column', flex: 1, minWidth: 0 }),
]);

const title = style([
  resetStyles.box,
  layered({ ...typography.bodyStrong, color: vars.text.primary }),
]);

const description = style([
  resetStyles.box,
  layered({ ...typography.voiceBodyDense, color: vars.text.secondary }),
]);

const toggle = style([
  toggleStyles.toggle,
  layered({
    selectors: {
      // The row already dims as a whole.
      '&[data-disabled]': { opacity: 1 },
    },
  }),
]);

export const settingRowStyles = { row, text, title, description, toggle };
