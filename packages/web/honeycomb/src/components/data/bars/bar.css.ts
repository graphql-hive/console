import { vars } from '@graphql-hive/design-tokens';
import { layered } from '@graphql-hive/honeycomb-primitives/styles/layered';
import { resetStyles } from '@graphql-hive/honeycomb-primitives/styles/reset.css';
import { style } from '@vanilla-extract/css';

export const barStyles = {
  /** The 4px track of a share-of-total bar. The user gives it a width. */
  track: style([
    resetStyles.box,
    layered({
      display: 'block',
      height: vars.space[1],
      borderRadius: vars.radius.full,
      background: vars.bg.track,
      overflow: 'hidden',
    }),
  ]),

  /** The filled part. The user gives it a width as a share of the track. */
  fill: style([
    resetStyles.box,
    layered({
      display: 'block',
      height: '100%',
      borderRadius: vars.radius.full,
      background: vars.accent.line,
    }),
  ]),
};
