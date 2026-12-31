import { layered } from '@graphql-hive/honeycomb-primitives/styles/layered';
import { resetStyles } from '@graphql-hive/honeycomb-primitives/styles/reset.css';
import { style } from '@vanilla-extract/css';

export const roleFormStyles = {
  // Why a permission is off, on its own line under what it does.
  reason: style([resetStyles.box, layered({ display: 'block' })]),
};
