import { vars } from '@graphql-hive/design-tokens';
import { layered } from '@graphql-hive/honeycomb-primitives/styles/layered';
import { resetStyles } from '@graphql-hive/honeycomb-primitives/styles/reset.css';
import { style } from '@vanilla-extract/css';

export const tableBlockStyles = {
  search: style([
    resetStyles.box,
    layered({ width: '20rem', maxWidth: '100%', marginBlockEnd: vars.space[1] }),
  ]),
};
