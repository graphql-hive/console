import { typography, vars } from '@graphql-hive/design-tokens';
import { style } from '@vanilla-extract/css';
import { layered } from '../../../styles/layered';
import { resetStyles } from '../../../styles/reset.css';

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

  descriptionDense: style([
    resetStyles.box,
    layered({ ...typography.bodyDense, color: vars.text.secondary }),
  ]),

  fields: style([resetStyles.box, stack]),
  fieldsFill: style([resetStyles.box, stack, layered({ flex: 1, minHeight: 0 })]),
};
