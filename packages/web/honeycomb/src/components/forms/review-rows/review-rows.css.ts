import { typography, vars } from '@graphql-hive/design-tokens';
import { layered } from '@graphql-hive/honeycomb-primitives/styles/layered';
import { resetStyles } from '@graphql-hive/honeycomb-primitives/styles/reset.css';
import { style } from '@vanilla-extract/css';

const label = style([
  resetStyles.box,
  layered({ ...typography.label, color: vars.text.secondary }),
]);

const value = style([
  resetStyles.box,
  layered({ ...typography.voiceBody, color: vars.text.primary, overflowWrap: 'anywhere' }),
]);

export const reviewRowsStyles = { label, value };
