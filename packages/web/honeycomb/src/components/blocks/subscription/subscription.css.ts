import { typography, vars } from '@graphql-hive/design-tokens';
import { layered } from '@graphql-hive/honeycomb-primitives/styles/layered';
import { resetStyles } from '@graphql-hive/honeycomb-primitives/styles/reset.css';
import { style } from '@vanilla-extract/css';

const stack = { display: 'flex', flexDirection: 'column', minWidth: 0 } as const;

export const subscriptionStyles = {
  /** The last line of a price table: what it adds up to. */
  total: style([
    resetStyles.box,
    layered({
      display: 'flex',
      flex: 1,
      justifyContent: 'space-between',
      gap: vars.space[3],
      minWidth: 0,
    }),
  ]),
  totalValue: style([resetStyles.box, layered({ color: vars.text.primary })]),

  payment: style([
    resetStyles.box,
    layered({ ...stack, gap: vars.space[2.5], paddingBlock: `0.875rem ${vars.space[2.5]}` }),
  ]),
  paymentRow: style([
    resetStyles.box,
    layered({
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      flexWrap: 'wrap',
      gap: vars.space[4],
    }),
  ]),
  card: style([
    resetStyles.box,
    layered({
      display: 'flex',
      alignItems: 'center',
      gap: vars.space[3],
      minWidth: 0,
      color: vars.text.secondary,
    }),
  ]),
  cardText: style([resetStyles.box, layered({ ...stack, gap: vars.space[0.5] })]),
  cardName: style([
    resetStyles.box,
    layered({ ...typography.voiceBody, color: vars.text.primary }),
  ]),
  cardExpiry: style([resetStyles.box, layered({ ...typography.help, color: vars.text.secondary })]),
  paymentActions: style([
    resetStyles.box,
    layered({ display: 'flex', alignItems: 'center', gap: vars.space[4] }),
  ]),
  why: style([resetStyles.box, layered({ ...typography.help, color: vars.text.secondary })]),

  usage: style([resetStyles.box, layered({ ...stack })]),
  usageNote: style([resetStyles.box, layered({ ...typography.help, color: vars.text.secondary })]),
  usageLegend: style([
    resetStyles.box,
    layered({ display: 'flex', alignItems: 'center', gap: vars.space[3] }),
  ]),
};
