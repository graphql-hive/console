import { typography, vars } from '@graphql-hive/design-tokens';
import { layered } from '@graphql-hive/honeycomb-primitives/styles/layered';
import { listStyles } from '@graphql-hive/honeycomb-primitives/styles/list.css';
import { resetStyles } from '@graphql-hive/honeycomb-primitives/styles/reset.css';
import { truncate } from '@graphql-hive/honeycomb-primitives/styles/truncate';
import { style, styleVariants } from '@vanilla-extract/css';

const column = { display: 'flex', flexDirection: 'column', minWidth: 0 } as const;

export const membersStyles = {
  count: style([resetStyles.box, layered({ ...typography.metric, color: vars.text.primary })]),

  roles: style([
    resetStyles.box,
    layered({ ...typography.voiceBodyDense, color: vars.text.secondary }),
  ]),

  list: style([listStyles.list, layered({ gap: vars.space[3.5] })]),

  quiet: style([resetStyles.box, layered({ ...typography.bodyDense, color: vars.text.tertiary })]),

  text: style([resetStyles.box, layered({ ...column, flex: 1, gap: vars.space[0.5] })]),

  email: style([
    resetStyles.box,
    layered({ ...typography.bodyDense, ...truncate, color: vars.text.primary }),
  ]),

  detail: style([
    resetStyles.box,
    layered({ ...typography.bodyDense, ...truncate, color: vars.text.tertiary }),
  ]),

  status: styleVariants({
    neutral: [resetStyles.box],
    warning: [resetStyles.box, layered({ color: vars.status.warning })],
    danger: [resetStyles.box, layered({ color: vars.status.danger })],
  }),

  // The button hangs into the block's padding so its label ends where the row does.
  action: style([
    resetStyles.box,
    layered({ display: 'flex', flex: 'none', marginInline: `calc(-1 * ${vars.space[2.5]})` }),
  ]),
};
