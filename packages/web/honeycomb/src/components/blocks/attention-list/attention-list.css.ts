import { typography, vars } from '@graphql-hive/design-tokens';
import { style, styleVariants } from '@vanilla-extract/css';
import { layered } from '../../../styles/layered';
import { resetStyles } from '../../../styles/reset.css';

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
