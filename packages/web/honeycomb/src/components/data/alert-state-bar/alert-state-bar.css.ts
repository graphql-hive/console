import { vars } from '@graphql-hive/design-tokens';
import { layered } from '@graphql-hive/honeycomb-primitives/styles/layered';
import { resetStyles } from '@graphql-hive/honeycomb-primitives/styles/reset.css';
import { style, styleVariants } from '@vanilla-extract/css';

const states = {
  normal: vars.status.successMuted,
  pending: vars.status.warningFill,
  firing: vars.status.danger,
  recovering: vars.status.info,
  paused: vars.border.strong,
};

export const alertStateBarStyles = {
  root: style([resetStyles.box, layered({ display: 'flex', gap: vars.space[0.5], minWidth: 0 })]),

  size: styleVariants({ sm: '0.5rem', md: '1rem' }, height => layered({ height })),

  /** A state's color, for a legend's swatch. */
  fill: styleVariants(states, background => layered({ background })),

  // A stretch too short to see at its share still shows as a sliver.
  segment: styleVariants(states, background => [
    resetStyles.box,
    layered({
      flexBasis: 0,
      minWidth: vars.space[0.5],
      borderRadius: vars.radius['2xs'],
      background,
    }),
  ]),
};
