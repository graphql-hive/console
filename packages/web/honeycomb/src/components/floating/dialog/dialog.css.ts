import { typography, vars } from '@graphql-hive/design-tokens';
import { layered } from '@graphql-hive/honeycomb-primitives/styles/layered';
import { resetStyles } from '@graphql-hive/honeycomb-primitives/styles/reset.css';
import { style } from '@vanilla-extract/css';

export const dialogStyles = {
  popup: style([
    resetStyles.box,
    layered({
      position: 'fixed',
      top: '50%',
      left: '50%',
      translate: '-50% -50%',
      display: 'flex',
      flexDirection: 'column',
      width: `min(26.25rem, calc(100vw - 2 * ${vars.space[4]}))`,
      maxHeight: `calc(100dvh - 2 * ${vars.space[4]})`,
      overflow: 'hidden',
      transformOrigin: 'center',
    }),
  ]),

  inner: style([
    resetStyles.box,
    layered({
      display: 'flex',
      flexDirection: 'column',
      gap: vars.space[3],
      padding: vars.space[5],
    }),
  ]),

  title: style([
    resetStyles.box,
    layered({ ...typography.voiceHeading, color: vars.text.primary }),
  ]),

  body: style([resetStyles.box, layered({ ...typography.voiceBody, color: vars.text.secondary })]),

  actions: style([
    resetStyles.box,
    layered({
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'end',
      gap: vars.space[2],
      paddingBlockStart: vars.space[2],
    }),
  ]),
};
