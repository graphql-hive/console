import { typography, vars } from '@graphql-hive/design-tokens';
import { layered } from '@graphql-hive/honeycomb-primitives/styles/layered';
import { resetStyles } from '@graphql-hive/honeycomb-primitives/styles/reset.css';
import { style, styleVariants } from '@vanilla-extract/css';

const lead = [resetStyles.box, layered({ display: 'flex', flex: 'none' })];

export const attentionListStyles = {
  root: style([
    resetStyles.box,
    layered({ display: 'flex', flexDirection: 'column', minWidth: 0 }),
  ]),

  item: style([
    resetStyles.box,
    layered({ display: 'flex', flexDirection: 'column', minWidth: 0 }),
  ]),

  lead: styleVariants({
    danger: [...lead, layered({ color: vars.status.danger })],
    warning: [...lead, layered({ color: vars.status.warning })],
  }),

  footnote: style([
    resetStyles.box,
    layered({
      ...typography.bodyDense,
      paddingBlockStart: vars.space[2],
      color: vars.text.tertiary,
    }),
  ]),
};
