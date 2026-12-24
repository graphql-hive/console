import { typography, vars } from '@graphql-hive/design-tokens';
import { layered } from '@graphql-hive/honeycomb-primitives/styles/layered';
import { resetStyles } from '@graphql-hive/honeycomb-primitives/styles/reset.css';
import { style } from '@vanilla-extract/css';

export const upgradeReportStyles = {
  status: style([resetStyles.box, layered({ ...typography.bodyDense, color: vars.text.tertiary })]),
  errorList: style([resetStyles.box, layered({ alignSelf: 'stretch' })]),

  message: style([
    resetStyles.box,
    layered({ ...typography.bodyDense, color: vars.text.secondary }),
  ]),
  note: style([
    resetStyles.box,
    layered({ ...typography.voiceBodyDense, color: vars.text.secondary }),
  ]),
};
