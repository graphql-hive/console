import { typography, vars } from '@graphql-hive/design-tokens';
import { layered } from '@graphql-hive/honeycomb-primitives/styles/layered';
import { resetStyles } from '@graphql-hive/honeycomb-primitives/styles/reset.css';
import { style } from '@vanilla-extract/css';

export const contractsBlockStyles = {
  tags: style([
    resetStyles.box,
    layered({ display: 'flex', flexWrap: 'wrap', gap: vars.space[1], minWidth: 0 }),
  ]),
  none: style([resetStyles.box, layered({ ...typography.bodyDense, color: vars.text.tertiary })]),
};
