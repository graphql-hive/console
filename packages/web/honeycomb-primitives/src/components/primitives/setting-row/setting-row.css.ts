import { typography, vars } from '@graphql-hive/design-tokens';
import { style } from '@vanilla-extract/css';
import { layered } from '../../../styles/layered';
import { resetStyles } from '../../../styles/reset.css';
import { toggleStyles } from '../toggle/toggle.css';

const line = style([
  resetStyles.box,
  layered({
    display: 'flex',
    alignItems: 'center',
    gap: vars.space[3],
    paddingBlockStart: vars.space[3],
    // The rule sits under the padding, as Figma's stroke does.
    paddingBlockEnd: `calc(${vars.space[3]} + 1px)`,
    boxShadow: `inset 0 -1px 0 ${vars.border.subtle}`,
  }),
]);

export const settingRowStyles = {
  row: style([
    line,
    layered({
      cursor: 'pointer',
      selectors: {
        '&[data-disabled]': { opacity: 0.5, cursor: 'not-allowed' },
      },
    }),
  ]),

  actionRow: style([line, layered({ gap: vars.space[6] })]),

  action: style([resetStyles.box, layered({ display: 'flex', flex: 'none' })]),

  text: style([
    resetStyles.box,
    layered({
      display: 'flex',
      flexDirection: 'column',
      gap: vars.space[1],
      flex: 1,
      minWidth: 0,
    }),
  ]),

  title: style([resetStyles.box, layered({ ...typography.bodyStrong, color: vars.text.primary })]),

  description: style([
    resetStyles.box,
    layered({ ...typography.voiceBodyDense, color: vars.text.secondary }),
  ]),

  toggle: style([
    toggleStyles.toggle,
    layered({
      selectors: {
        // The row already dims as a whole.
        '&[data-disabled]': { opacity: 1 },
      },
    }),
  ]),
};
