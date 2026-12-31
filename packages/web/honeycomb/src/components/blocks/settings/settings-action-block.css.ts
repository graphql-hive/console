import { layered } from '@graphql-hive/honeycomb-primitives/styles/layered';
import { resetStyles } from '@graphql-hive/honeycomb-primitives/styles/reset.css';
import { style } from '@vanilla-extract/css';

export const settingsActionBlockStyles = {
  field: style([resetStyles.box, layered({ width: '32.5rem', maxWidth: '100%' })]),
};
