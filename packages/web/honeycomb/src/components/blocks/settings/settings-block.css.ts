import { typography, vars } from '@graphql-hive/design-tokens';
import { layered } from '@graphql-hive/honeycomb-primitives/styles/layered';
import { resetStyles } from '@graphql-hive/honeycomb-primitives/styles/reset.css';
import { style, styleVariants } from '@vanilla-extract/css';

const column = style([
  resetStyles.box,
  layered({ display: 'flex', flexDirection: 'column', gap: vars.space[3], minWidth: 0 }),
]);

export const settingsBlockStyles = {
  content: styleVariants({
    stretch: [column],
    start: [column, layered({ alignItems: 'flex-start' })],
  }),

  /** A sentence in the block, in the description's voice. */
  text: style([resetStyles.box, layered({ ...typography.body, color: vars.text.secondary })]),

  start: style([resetStyles.box, layered({ display: 'flex', alignSelf: 'flex-start' })]),

  /** One or two small buttons in a row. */
  actions: style([
    resetStyles.box,
    layered({ display: 'flex', flexWrap: 'wrap', gap: vars.space[2] }),
  ]),
};
