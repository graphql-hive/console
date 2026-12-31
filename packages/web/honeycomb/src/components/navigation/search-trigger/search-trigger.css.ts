import { typography, vars } from '@graphql-hive/design-tokens';
import { edge } from '@graphql-hive/honeycomb-primitives/styles/edge';
import { focusRing } from '@graphql-hive/honeycomb-primitives/styles/focus';
import { layered } from '@graphql-hive/honeycomb-primitives/styles/layered';
import { transition } from '@graphql-hive/honeycomb-primitives/styles/motion';
import { popupOpen } from '@graphql-hive/honeycomb-primitives/styles/popup-open';
import { resetStyles } from '@graphql-hive/honeycomb-primitives/styles/reset.css';
import { truncate } from '@graphql-hive/honeycomb-primitives/styles/truncate';
import { style } from '@vanilla-extract/css';

export const searchTriggerStyles = {
  trigger: style([
    resetStyles.box,
    layered({
      ...focusRing,
      ...transition('box-shadow'),
      display: 'flex',
      alignItems: 'center',
      gap: vars.space[2],
      width: '100%',
      height: '2rem',
      paddingInline: `${vars.space[2.5]} ${vars.space[2]}`,
      borderRadius: vars.radius.md,
      background: vars.bg.surface,
      boxShadow: vars.shadow.lift,
      color: vars.text.tertiary,
      cursor: 'pointer',
      selectors: {
        ...focusRing.selectors,
        [`&${popupOpen}`]: {
          boxShadow: `${edge(vars.border.control)}, ${vars.shadow.lift}`,
        },
      },
    }),
  ]),

  label: style([
    resetStyles.box,
    layered({
      ...typography.bodyDense,
      flex: 1,
      ...truncate,
      textAlign: 'start',
    }),
  ]),
};
