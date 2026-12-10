import { typography, vars } from '@graphql-hive/design-tokens';
import { layered } from '@graphql-hive/honeycomb-primitives/styles/layered';
import { resetStyles } from '@graphql-hive/honeycomb-primitives/styles/reset.css';
import { style } from '@vanilla-extract/css';

const column = (gap: string) =>
  style([resetStyles.box, layered({ display: 'flex', flexDirection: 'column', gap, minWidth: 0 })]);

export const proposalsStyles = {
  // The Filter row over the panel.
  proposals: column(vars.space[4]),

  list: column(vars.space[2.5]),
  threads: style([column(vars.space[2.5]), layered({ paddingBlockStart: vars.space[1] })]),
  details: style([column(vars.space[3]), layered({ paddingBlockStart: vars.space[1] })]),
  fields: column(vars.space[3]),
  note: style([resetStyles.box, layered({ ...typography.bodyDense, color: vars.text.secondary })]),
  quietNote: style([
    resetStyles.box,
    layered({ ...typography.bodyDense, color: vars.text.tertiary }),
  ]),
};
