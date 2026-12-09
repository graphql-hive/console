import { typography, vars } from '@graphql-hive/design-tokens';
import { layered } from '@graphql-hive/honeycomb-primitives/styles/layered';
import { resetStyles } from '@graphql-hive/honeycomb-primitives/styles/reset.css';
import { style } from '@vanilla-extract/css';

const column = { display: 'flex', flexDirection: 'column', minWidth: 0 } as const;

export const supportStyles = {
  // The Filter row over the panel.
  tickets: style([resetStyles.box, layered({ ...column, gap: vars.space[4] })]),

  message: style([resetStyles.box, layered({ maxWidth: '35rem', paddingBlock: vars.space[4] })]),

  thread: style([
    resetStyles.box,
    layered({
      ...column,
      gap: vars.space[6],
      paddingBlock: vars.space[2],
      paddingInline: vars.space[1],
    }),
  ]),

  messages: style([resetStyles.box, layered({ ...column, gap: vars.space[5], listStyle: 'none' })]),

  reply: style([resetStyles.box, layered({ ...column, gap: vars.space[3] })]),

  actions: style([resetStyles.box, layered({ display: 'flex', gap: vars.space[2] })]),

  about: style([resetStyles.box, layered({ ...column, gap: vars.space[2.5] })]),

  note: style([resetStyles.box, layered({ ...typography.bodyDense, color: vars.text.secondary })]),
};
