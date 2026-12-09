import { typography, vars } from '@graphql-hive/design-tokens';
import { layered } from '@graphql-hive/honeycomb-primitives/styles/layered';
import { resetStyles } from '@graphql-hive/honeycomb-primitives/styles/reset.css';
import { style } from '@vanilla-extract/css';

export const notificationsStyles = {
  // Under an open delivery: closer to its row than the table sets a detail, stepped in 24px from
  // the row's edge and out to its end.
  details: style([
    resetStyles.box,
    layered({
      marginBlockStart: `calc(-1 * ${vars.space[2]})`,
      marginInlineStart: vars.space[3],
      marginInlineEnd: `calc(-1 * ${vars.space[3]})`,
    }),
  ]),

  facts: style([
    resetStyles.box,
    layered({
      display: 'flex',
      flexWrap: 'wrap',
      columnGap: vars.space[12],
      rowGap: vars.space[1],
    }),
  ]),

  factsColumn: style([resetStyles.box, layered({ flex: '1 1 16rem', minWidth: 0 })]),

  manage: style([
    resetStyles.box,
    layered({
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'flex-start',
      gap: vars.space[2.5],
    }),
  ]),

  sending: style([resetStyles.box, layered({ alignSelf: 'stretch' })]),

  slack: style([
    resetStyles.box,
    layered({ display: 'flex', alignItems: 'center', gap: vars.space[3] }),
  ]),

  slackText: style([
    resetStyles.box,
    layered({
      display: 'flex',
      flex: 1,
      flexDirection: 'column',
      alignItems: 'flex-start',
      gap: vars.space[1],
      minWidth: 0,
    }),
  ]),

  slackDescription: style([
    resetStyles.box,
    layered({ ...typography.body, color: vars.text.secondary }),
  ]),
};
