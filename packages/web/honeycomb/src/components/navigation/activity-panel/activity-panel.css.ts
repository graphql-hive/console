import { vars } from '@graphql-hive/design-tokens';
import { layered } from '@graphql-hive/honeycomb-primitives/styles/layered';
import { resetStyles } from '@graphql-hive/honeycomb-primitives/styles/reset.css';
import { style } from '@vanilla-extract/css';

export const activityPanelStyles = {
  panel: style([
    resetStyles.box,
    layered({
      display: 'flex',
      flexDirection: 'column',
      width: '25rem',
      maxHeight: 'var(--available-height)',
    }),
  ]),

  filter: style([
    resetStyles.box,
    layered({
      display: 'flex',
      flex: 'none',
      paddingInline: vars.space[4],
      paddingBlockEnd: vars.space[3],
    }),
  ]),

  body: style([
    resetStyles.box,
    layered({
      display: 'flex',
      flexDirection: 'column',
      gap: vars.space[1],
      padding: vars.space[2],
    }),
  ]),

  entry: style([resetStyles.box, layered({ textDecoration: 'none' })]),
};
