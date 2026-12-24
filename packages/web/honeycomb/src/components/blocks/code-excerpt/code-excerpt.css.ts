import { vars } from '@graphql-hive/design-tokens';
import { layered } from '@graphql-hive/honeycomb-primitives/styles/layered';
import { resetStyles } from '@graphql-hive/honeycomb-primitives/styles/reset.css';
import { style, styleVariants } from '@vanilla-extract/css';

const root = style([
  resetStyles.box,
  layered({
    minWidth: 0,
    border: `1px solid ${vars.border.subtle}`,
    borderRadius: vars.radius.md,
    backgroundColor: vars.bg.surface,
  }),
]);

export const codeExcerptStyles = {
  root: styleVariants({
    plain: [root, layered({ padding: `${vars.space[3]} ${vars.space[4]}` })],
    numbered: [root, layered({ paddingBlock: vars.space[1.5], overflow: 'hidden' })],
  }),
};
