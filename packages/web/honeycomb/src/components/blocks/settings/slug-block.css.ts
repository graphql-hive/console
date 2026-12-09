import { typography, vars } from '@graphql-hive/design-tokens';
import { layered } from '@graphql-hive/honeycomb-primitives/styles/layered';
import { resetStyles } from '@graphql-hive/honeycomb-primitives/styles/reset.css';
import { style } from '@vanilla-extract/css';

export const slugBlockStyles = {
  content: style([
    resetStyles.box,
    layered({ display: 'flex', flexDirection: 'column', gap: vars.space[3] }),
  ]),

  text: style([resetStyles.box, layered({ ...typography.body, color: vars.text.secondary })]),

  form: style([
    resetStyles.box,
    layered({ display: 'flex', alignItems: 'flex-start', gap: vars.space[2] }),
  ]),

  field: style([resetStyles.box, layered({ width: '18.5rem', maxWidth: '100%', minWidth: 0 })]),

  // Under the field's label and centered on the control, wherever an error line ends.
  save: style([
    resetStyles.box,
    layered({
      display: 'flex',
      flex: 'none',
      marginBlockStart: `calc(${typography.label.lineHeight} + ${vars.space[1.5]} + ${vars.space[1]})`,
    }),
  ]),
};
