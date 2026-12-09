import { vars } from '@graphql-hive/design-tokens';
import { layered } from '@graphql-hive/honeycomb-primitives/styles/layered';
import { resetStyles } from '@graphql-hive/honeycomb-primitives/styles/reset.css';
import { style } from '@vanilla-extract/css';

export const codeExcerptStyles = {
  root: style([
    resetStyles.box,
    layered({
      minWidth: 0,
      padding: `${vars.space[3]} ${vars.space[4]}`,
      border: `1px solid ${vars.border.subtle}`,
      borderRadius: vars.radius.md,
      backgroundColor: vars.bg.surface,
    }),
  ]),
};
