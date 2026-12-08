import { vars } from '@graphql-hive/design-tokens';
import { layered } from '@graphql-hive/honeycomb-primitives/styles/layered';
import { resetStyles } from '@graphql-hive/honeycomb-primitives/styles/reset.css';
import { style, styleVariants } from '@vanilla-extract/css';

const lead = [resetStyles.box, layered({ display: 'flex', flex: 'none' })];

export const actionListStyles = {
  item: style([
    resetStyles.box,
    layered({ display: 'flex', flexDirection: 'column', minWidth: 0 }),
  ]),

  lead: styleVariants({
    default: [...lead, layered({ color: vars.text.secondary })],
    danger: [...lead, layered({ color: vars.status.danger })],
  }),

  title: styleVariants({
    default: [resetStyles.box],
    danger: [resetStyles.box, layered({ color: vars.status.danger })],
  }),

  caret: style([
    resetStyles.box,
    layered({ display: 'flex', flex: 'none', color: vars.text.secondary }),
  ]),
};
