import { typography, vars } from '@graphql-hive/design-tokens';
import { layered } from '@graphql-hive/honeycomb-primitives/styles/layered';
import { resetStyles } from '@graphql-hive/honeycomb-primitives/styles/reset.css';
import { style } from '@vanilla-extract/css';

export const tokenFormStyles = {
  // Where a token reaches, in words, when there is nothing to pick.
  access: style([resetStyles.box, layered({ ...typography.help, color: vars.text.secondary })]),
};
