import { typography, vars } from '@graphql-hive/design-tokens';
import { layered } from '@graphql-hive/honeycomb-primitives/styles/layered';
import { resetStyles } from '@graphql-hive/honeycomb-primitives/styles/reset.css';
import { style } from '@vanilla-extract/css';

const stack = layered({ display: 'flex', flexDirection: 'column', gap: vars.space[3] });

export const formStyles = {
  form: style([resetStyles.box, stack]),
  formFill: style([resetStyles.box, stack, layered({ flex: 1, minHeight: 0 })]),

  title: style([
    resetStyles.box,
    layered({ ...typography.voiceHeading, color: vars.text.primary }),
  ]),

  description: style([
    resetStyles.box,
    layered({ ...typography.voiceBody, color: vars.text.secondary }),
  ]),

  fields: style([resetStyles.box, stack]),
  fieldsFill: style([resetStyles.box, stack, layered({ flex: 1, minHeight: 0 })]),
};
