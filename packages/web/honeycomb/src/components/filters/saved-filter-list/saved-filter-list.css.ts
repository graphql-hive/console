import { layered } from '@graphql-hive/honeycomb-primitives/styles/layered';
import { resetStyles } from '@graphql-hive/honeycomb-primitives/styles/reset.css';
import { style } from '@vanilla-extract/css';

export const savedFilterListStyles = {
  // Figma draws the list 240px wide with its 8px padding, which the menu's popover brings.
  list: style([resetStyles.box, layered({ width: '14rem', maxWidth: '100%' })]),
};
