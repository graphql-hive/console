import { typography, vars } from '@graphql-hive/design-tokens';
import { layered } from '@graphql-hive/honeycomb-primitives/styles/layered';
import { resetStyles } from '@graphql-hive/honeycomb-primitives/styles/reset.css';
import { style, styleVariants } from '@vanilla-extract/css';

const tones = {
  success: vars.status.success,
  warning: vars.status.warning,
  danger: vars.status.danger,
  info: vars.status.info,
  neutral: vars.border.strong,
};

export const metricAlertStyles = {
  root: style([
    resetStyles.box,
    layered({
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'flex-start',
      gap: vars.space[3.5],
      minWidth: 0,
    }),
  ]),

  timeline: style([
    resetStyles.box,
    layered({ display: 'flex', alignSelf: 'stretch', gap: vars.space[0.5], height: '0.5rem' }),
  ]),

  // A stretch too short to see at its share still shows as a sliver.
  segment: styleVariants(tones, background => [
    resetStyles.box,
    layered({
      flexBasis: 0,
      minWidth: vars.space[0.5],
      borderRadius: vars.radius['2xs'],
      background,
    }),
  ]),

  axis: style([
    resetStyles.box,
    layered({
      ...typography.codeSmall,
      display: 'flex',
      alignSelf: 'stretch',
      justifyContent: 'space-between',
      gap: vars.space[2],
      color: vars.text.tertiary,
    }),
  ]),
};
