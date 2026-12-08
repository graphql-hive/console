import { typography, vars } from '@graphql-hive/design-tokens';
import { style } from '@vanilla-extract/css';
import { layered } from '../../../styles/layered';
import { resetStyles } from '../../../styles/reset.css';

const stack = layered({ display: 'flex', flexDirection: 'column', gap: vars.space[3] });

export const formStyles = {
  form: style([resetStyles.box, stack]),

  title: style([
    resetStyles.box,
    layered({ ...typography.voiceHeading, color: vars.text.primary }),
  ]),

  description: style([
    resetStyles.box,
    layered({ ...typography.voiceBody, color: vars.text.secondary }),
  ]),

  fields: style([resetStyles.box, stack]),

  actions: style([
    resetStyles.box,
    layered({
      display: 'flex',
      flexWrap: 'wrap',
      alignItems: 'center',
      justifyContent: 'end',
      gap: vars.space[2],
      paddingBlockStart: vars.space[2],
    }),
  ]),
};
