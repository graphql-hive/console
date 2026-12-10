import { typography, vars } from '@graphql-hive/design-tokens';
import { layered } from '@graphql-hive/honeycomb-primitives/styles/layered';
import { resetStyles } from '@graphql-hive/honeycomb-primitives/styles/reset.css';
import { style } from '@vanilla-extract/css';

const numberWidth = '0.875rem';

export const compositionErrorsStyles = {
  list: style([
    resetStyles.box,
    layered({
      display: 'flex',
      flexDirection: 'column',
      gap: vars.space[3],
      listStyle: 'none',
    }),
  ]),

  error: style([
    resetStyles.box,
    layered({ display: 'flex', flexDirection: 'column', gap: vars.space[3] }),
  ]),

  row: style([
    resetStyles.box,
    layered({ display: 'flex', alignItems: 'flex-start', gap: vars.space[4] }),
  ]),

  number: style([
    resetStyles.box,
    layered({
      ...typography.codeSmall,
      flex: 'none',
      width: numberWidth,
      color: vars.text.tertiary,
    }),
  ]),

  message: style([
    resetStyles.box,
    layered({ ...typography.bodyDense, flex: 1, minWidth: 0, color: vars.text.primary }),
  ]),

  detail: style([
    resetStyles.box,
    layered({
      display: 'flex',
      flexDirection: 'column',
      gap: vars.space[2],
      // Lines up with the message, past the number.
      paddingInlineStart: `calc(${numberWidth} + ${vars.space[4]} + 1px)`,
    }),
  ]),

  location: style([
    resetStyles.box,
    layered({ display: 'flex', alignItems: 'center', gap: vars.space[3], minHeight: '1.25rem' }),
  ]),

  locationLabel: style([
    resetStyles.box,
    layered({
      ...typography.bodyDense,
      flex: 'none',
      width: '8.125rem',
      color: vars.text.secondary,
    }),
  ]),

  coordinate: style([
    resetStyles.box,
    layered({ ...typography.codeSmall, color: vars.text.primary }),
  ]),

  fix: style([
    resetStyles.box,
    layered({ ...typography.voiceBodyDense, color: vars.text.secondary }),
  ]),
};
