import { typography, vars } from '@graphql-hive/design-tokens';
import { layered } from '@graphql-hive/honeycomb-primitives/styles/layered';
import { resetStyles } from '@graphql-hive/honeycomb-primitives/styles/reset.css';
import { style } from '@vanilla-extract/css';

export const factsBlockStyles = {
  content: style([
    resetStyles.box,
    layered({ display: 'flex', flexDirection: 'column', gap: vars.space[2.5], minWidth: 0 }),
  ]),

  note: style([resetStyles.box, layered({ ...typography.bodyDense, color: vars.text.secondary })]),
};
