import { typography, vars } from '@graphql-hive/design-tokens';
import { layered } from '@graphql-hive/honeycomb-primitives/styles/layered';
import { resetStyles } from '@graphql-hive/honeycomb-primitives/styles/reset.css';
import { style } from '@vanilla-extract/css';

export const settingsActionBlockStyles = {
  content: style([
    resetStyles.box,
    layered({
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'flex-start',
      gap: vars.space[3],
    }),
  ]),

  text: style([resetStyles.box, layered({ ...typography.body, color: vars.text.secondary })]),

  field: style([resetStyles.box, layered({ width: '32.5rem', maxWidth: '100%' })]),

  actions: style([
    resetStyles.box,
    layered({ display: 'flex', flexWrap: 'wrap', gap: vars.space[2] }),
  ]),
};
