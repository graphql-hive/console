import { typography, vars } from '@graphql-hive/design-tokens';
import { layered } from '@graphql-hive/honeycomb-primitives/styles/layered';
import { resetStyles } from '@graphql-hive/honeycomb-primitives/styles/reset.css';
import { style } from '@vanilla-extract/css';

export const tokenFormStyles = {
  // A token's details scroll between the sheet's head and its buttons.
  scroll: style(layered({ flex: 1 })),

  fields: style([
    resetStyles.box,
    layered({ display: 'flex', flexDirection: 'column', gap: vars.space[3] }),
  ]),

  // Where a token reaches, in words, when there is nothing to pick.
  access: style([resetStyles.box, layered({ ...typography.help, color: vars.text.secondary })]),

  // The box and what checking it means, on one line.
  acknowledge: style([
    resetStyles.box,
    layered({
      ...typography.body,
      display: 'flex',
      alignItems: 'center',
      alignSelf: 'start',
      gap: vars.space[2],
      color: vars.text.primary,
      cursor: 'pointer',
    }),
  ]),
};
