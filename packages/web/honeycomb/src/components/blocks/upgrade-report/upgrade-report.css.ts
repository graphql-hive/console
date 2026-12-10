import { typography, vars } from '@graphql-hive/design-tokens';
import { layered } from '@graphql-hive/honeycomb-primitives/styles/layered';
import { resetStyles } from '@graphql-hive/honeycomb-primitives/styles/reset.css';
import { style } from '@vanilla-extract/css';

const column = (gap: string) =>
  style([resetStyles.box, layered({ display: 'flex', flexDirection: 'column', gap, minWidth: 0 })]);

export const upgradeReportStyles = {
  status: style([resetStyles.box, layered({ ...typography.bodyDense, color: vars.text.tertiary })]),

  sections: column(vars.space[10]),
  group: column(vars.space[4]),
  errors: style([column(vars.space[3]), layered({ alignItems: 'flex-start' })]),
  errorList: style([resetStyles.box, layered({ alignSelf: 'stretch' })]),

  message: style([
    resetStyles.box,
    layered({ ...typography.bodyDense, color: vars.text.secondary }),
  ]),

  news: column(vars.space[3]),
  note: style([
    resetStyles.box,
    layered({ ...typography.voiceBodyDense, color: vars.text.secondary }),
  ]),
};
