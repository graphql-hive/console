import { typography, vars } from '@graphql-hive/design-tokens';
import { focusRing } from '@graphql-hive/honeycomb-primitives/styles/focus';
import { layered } from '@graphql-hive/honeycomb-primitives/styles/layered';
import { transition } from '@graphql-hive/honeycomb-primitives/styles/motion';
import { popupOpen } from '@graphql-hive/honeycomb-primitives/styles/popup-open';
import { resetStyles } from '@graphql-hive/honeycomb-primitives/styles/reset.css';
import { truncate } from '@graphql-hive/honeycomb-primitives/styles/truncate';
import { style } from '@vanilla-extract/css';

const icon = layered({ display: 'flex', flex: 'none' });

export const contextButtonStyles = {
  button: style([
    resetStyles.box,
    layered({
      ...focusRing,
      ...transition('background-color'),
      display: 'inline-flex',
      alignItems: 'center',
      gap: vars.space[1],
      maxWidth: '100%',
      height: '2rem',
      paddingInline: `${vars.space[2.5]} ${vars.space[2]}`,
      borderRadius: vars.radius.md,
      cursor: 'pointer',
      userSelect: 'none',
      selectors: {
        ...focusRing.selectors,
        '&:hover': { background: vars.bg.hover },
        // The button stays filled while the panel it opened is showing.
        [`&${popupOpen}`]: { background: vars.fill.neutral },
      },
    }),
  ]),

  leadIcon: style([resetStyles.box, icon, layered({ color: vars.text.tertiary })]),
  targetIcon: style([resetStyles.box, icon, layered({ color: vars.text.secondary })]),

  project: style([
    resetStyles.box,
    layered({ ...typography.body, ...truncate, color: vars.text.secondary }),
  ]),

  target: style([
    resetStyles.box,
    layered({
      ...typography.bodyStrong,
      ...truncate,
      color: vars.text.primary,
      marginRight: vars.space[0.5],
    }),
  ]),
};
