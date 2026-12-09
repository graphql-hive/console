import { vars } from '@graphql-hive/design-tokens';
import { layered } from '@graphql-hive/honeycomb-primitives/styles/layered';
import { resetStyles } from '@graphql-hive/honeycomb-primitives/styles/reset.css';
import { style } from '@vanilla-extract/css';

export const newTicketFormStyles = {
  // The fields scroll between the sheet's head and its buttons.
  scroll: style(layered({ flex: 1 })),

  fields: style([
    resetStyles.box,
    layered({ display: 'flex', flexDirection: 'column', gap: vars.space[3] }),
  ]),

  priority: style([resetStyles.box, layered({ display: 'flex' })]),
};
