import { typography, vars } from '@graphql-hive/design-tokens';
import { layered } from '@graphql-hive/honeycomb-primitives/styles/layered';
import { resetStyles } from '@graphql-hive/honeycomb-primitives/styles/reset.css';
import { style } from '@vanilla-extract/css';

const stack = { display: 'flex', flexDirection: 'column', minWidth: 0 } as const;

export const manageSubscriptionStyles = {
  fields: style([resetStyles.box, layered({ ...stack, gap: vars.space[7] })]),

  plan: style([resetStyles.box, layered({ ...stack, gap: vars.space[3] })]),
  price: style([resetStyles.box, layered({ ...stack, gap: vars.space[0.5] })]),
  priceValue: style([
    resetStyles.box,
    layered({
      ...typography.metric,
      color: vars.text.primary,
      fontVariantNumeric: 'tabular-nums',
    }),
  ]),
  priceNote: style([
    resetStyles.box,
    layered({ ...typography.bodyDense, color: vars.text.secondary }),
  ]),
  rule: style([
    resetStyles.box,
    layered({ height: 1, border: 0, margin: 0, background: vars.border.subtle }),
  ]),
  features: style([resetStyles.box, layered({ ...stack, gap: vars.space[1.5] })]),
  feature: style([resetStyles.box, layered({ ...typography.bodyDense, color: vars.text.primary })]),

  volume: style([
    resetStyles.box,
    layered({ display: 'flex', alignItems: 'flex-start', gap: vars.space[4] }),
  ]),
  volumeSlider: style([resetStyles.box, layered({ flex: 1, minWidth: 0 })]),
  volumeField: style([resetStyles.box, layered({ flex: 'none', width: '11.25rem' })]),

  slider: style([resetStyles.box, layered({ ...stack, gap: vars.space[1.5] })]),
  scale: style([resetStyles.box, layered({ position: 'relative', height: '1rem' })]),
  tick: style([
    resetStyles.box,
    layered({
      ...typography.codeSmall,
      position: 'absolute',
      insetBlockStart: 0,
      color: vars.text.tertiary,
      whiteSpace: 'nowrap',
    }),
  ]),

  summaryText: style([
    resetStyles.box,
    layered({ ...typography.body, margin: 0, color: vars.text.secondary }),
  ]),

  payment: style([resetStyles.box, layered({ ...stack, gap: vars.space[6] })]),
  discount: style([resetStyles.box, layered({ width: '13.75rem' })]),

  cardHead: style([
    resetStyles.box,
    layered({
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: vars.space[2],
    }),
  ]),
  cardLabel: style([resetStyles.box, layered({ ...typography.link, color: vars.text.primary })]),
  cardSecured: style([
    resetStyles.box,
    layered({ ...typography.help, color: vars.text.secondary }),
  ]),
  cardBody: style([
    resetStyles.box,
    layered({ ...stack, gap: vars.space[3], padding: vars.space[2] }),
  ]),
  cardControl: style([resetStyles.box, layered({ ...stack, gap: vars.space[1.5] })]),
  cardHelp: style([resetStyles.box, layered({ ...typography.help, color: vars.text.secondary })]),
  cardError: style([resetStyles.box, layered({ ...typography.help, color: vars.status.danger })]),
};
