import { vars } from '@graphql-hive/design-tokens';
import { layered } from '@graphql-hive/honeycomb-primitives/styles/layered';
import { resetStyles } from '@graphql-hive/honeycomb-primitives/styles/reset.css';
import { style } from '@vanilla-extract/css';

export const channelFormStyles = {
  // The fields scroll between the sheet's head and its buttons.
  scroll: style(layered({ flex: 1 })),

  fields: style([
    resetStyles.box,
    layered({ display: 'flex', flexDirection: 'column', gap: vars.space[3] }),
  ]),

  link: style([resetStyles.box, layered({ display: 'flex' })]),

  // The button, then what the channel answered. A long answer goes under the button.
  test: style([
    resetStyles.box,
    layered({
      display: 'flex',
      flexWrap: 'wrap',
      alignItems: 'center',
      columnGap: vars.space[3],
      minHeight: '1.75rem',
    }),
  ]),

  result: style([resetStyles.box, layered({ display: 'flex' })]),
};
