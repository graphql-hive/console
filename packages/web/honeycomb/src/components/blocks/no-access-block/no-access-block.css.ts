import { vars } from '@graphql-hive/design-tokens';
import { layered } from '@graphql-hive/honeycomb-primitives/styles/layered';
import { resetStyles } from '@graphql-hive/honeycomb-primitives/styles/reset.css';
import { style } from '@vanilla-extract/css';

export const noAccessBlockStyles = {
  message: style([resetStyles.box, layered({ maxWidth: '35rem', paddingBlock: vars.space[4] })]),
};
