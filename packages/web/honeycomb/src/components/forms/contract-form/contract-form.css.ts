import { typography, vars } from '@graphql-hive/design-tokens';
import { layered } from '@graphql-hive/honeycomb-primitives/styles/layered';
import { resetStyles } from '@graphql-hive/honeycomb-primitives/styles/reset.css';
import { style } from '@vanilla-extract/css';

export const contractFormStyles = {
  // The fields scroll between the sheet's head and its buttons.
  scroll: style(layered({ flex: 1 })),
  fields: style([
    resetStyles.box,
    layered({ display: 'flex', flexDirection: 'column', gap: vars.space[4], minWidth: 0 }),
  ]),
  check: style([
    resetStyles.box,
    layered({
      ...typography.body,
      display: 'flex',
      alignItems: 'center',
      gap: vars.space[2],
      alignSelf: 'start',
      color: vars.text.primary,
      cursor: 'pointer',
    }),
  ]),
};
