import { vars } from '@graphql-hive/design-tokens';
import { layered } from '@graphql-hive/honeycomb-primitives/styles/layered';
import { resetStyles } from '@graphql-hive/honeycomb-primitives/styles/reset.css';
import { style } from '@vanilla-extract/css';

export const runSheetStyles = {
  root: style([
    resetStyles.box,
    layered({
      minWidth: 0,
      // Figma draws 16 under the description; the Sheet's own gap is 12.
      marginBlockStart: vars.space[1],
    }),
  ]),
};
