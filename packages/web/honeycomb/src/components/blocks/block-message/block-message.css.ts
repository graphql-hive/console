import { typography, vars } from '@graphql-hive/design-tokens';
import { layered } from '@graphql-hive/honeycomb-primitives/styles/layered';
import { resetStyles } from '@graphql-hive/honeycomb-primitives/styles/reset.css';
import { style, styleVariants } from '@vanilla-extract/css';

export const blockMessageStyles = {
  message: style([
    resetStyles.box,
    layered({ display: 'flex', alignItems: 'start', gap: vars.space[2.5] }),
  ]),

  // As tall as the body's first line, so the icon centers on it.
  icon: styleVariants(
    { m: typography.voiceBody.lineHeight, s: typography.voiceBodyDense.lineHeight },
    height => [
      resetStyles.box,
      layered({
        display: 'flex',
        flex: 'none',
        alignItems: 'center',
        height,
        color: vars.text.secondary,
        selectors: { '&[data-kind="empty"]': { color: vars.text.tertiary } },
      }),
    ],
  ),

  text: styleVariants({ m: vars.space[1.5], s: vars.space[2] }, gap => [
    resetStyles.box,
    layered({
      display: 'flex',
      flex: 1,
      flexDirection: 'column',
      alignItems: 'start',
      gap,
      minWidth: 0,
    }),
  ]),

  body: styleVariants({ m: typography.voiceBody, s: typography.voiceBodyDense }, type => [
    resetStyles.box,
    layered({ ...type, color: vars.text.secondary }),
  ]),
};
