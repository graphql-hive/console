import { typography, vars } from '@graphql-hive/design-tokens';
import { layered } from '@graphql-hive/honeycomb-primitives/styles/layered';
import { resetStyles } from '@graphql-hive/honeycomb-primitives/styles/reset.css';
import { truncate } from '@graphql-hive/honeycomb-primitives/styles/truncate';
import { style } from '@vanilla-extract/css';

export const selectStyles = {
  // On the Input's field, so the two line up in a form.
  trigger: style(
    layered({
      width: '100%',
      cursor: 'pointer',
      textAlign: 'start',
      selectors: {
        '&:focus-visible': { outlineColor: vars.focus.ring },
        '&:disabled': { opacity: 0.5, cursor: 'not-allowed' },
      },
    }),
  ),

  value: style([
    resetStyles.box,
    layered({ ...typography.body, ...truncate, flex: 1, minWidth: 0, color: vars.text.primary }),
  ]),

  placeholder: style(layered({ color: vars.text.tertiary })),
};
