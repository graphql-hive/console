import { typography, vars } from '@graphql-hive/design-tokens';
import { layered } from '@graphql-hive/honeycomb-primitives/styles/layered';
import { resetStyles } from '@graphql-hive/honeycomb-primitives/styles/reset.css';
import { style } from '@vanilla-extract/css';

export const profileStyles = {
  text: style([resetStyles.box, layered({ ...typography.body, color: vars.text.secondary })]),

  field: style([resetStyles.box, layered({ width: '20rem', maxWidth: '100%' })]),

  rows: style([resetStyles.box, layered({ display: 'flex', flexDirection: 'column' })]),

  tokens: style([
    resetStyles.box,
    layered({ paddingBlockStart: vars.space[1], paddingBlockEnd: vars.space[3] }),
  ]),
};
