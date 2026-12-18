import { typography, vars } from '@graphql-hive/design-tokens';
import { layered } from '@graphql-hive/honeycomb-primitives/styles/layered';
import { resetStyles } from '@graphql-hive/honeycomb-primitives/styles/reset.css';
import { globalStyle, style, styleVariants } from '@vanilla-extract/css';

const column = { display: 'flex', flexDirection: 'column' } as const;

export const entryStyles = {
  body: styleVariants({
    start: [
      resetStyles.box,
      layered({ ...column, gap: vars.space[4], padding: `${vars.space[5]} ${vars.space[4]}` }),
    ],
    centered: [
      resetStyles.box,
      layered({
        ...column,
        alignItems: 'center',
        gap: vars.space[4],
        padding: `calc(${vars.space[12]} + ${vars.space[2]}) ${vars.space[4]}`,
        textAlign: 'center',
      }),
    ],
  }),

  fields: style([resetStyles.box, layered({ ...column, gap: vars.space[4] })]),
  // A field and the link under it, set as close as the field's own help line.
  withLink: style([resetStyles.box, layered({ ...column, gap: vars.space[1.5] })]),
  pair: style([
    resetStyles.box,
    layered({ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: vars.space[4] }),
  ]),

  or: style([
    resetStyles.box,
    layered({
      ...typography.body,
      display: 'flex',
      alignItems: 'center',
      gap: vars.space[4],
      color: vars.text.tertiary,
      '::before': { content: '', flex: 1, height: '1px', background: vars.border.subtle },
      '::after': { content: '', flex: 1, height: '1px', background: vars.border.subtle },
    }),
  ]),

  providers: style([resetStyles.box, layered({ ...column, gap: vars.space[4] })]),

  footer: style([
    resetStyles.box,
    layered({
      ...typography.bodyDense,
      display: 'flex',
      flexWrap: 'wrap',
      justifyContent: 'center',
      gap: vars.space[1],
      color: vars.text.secondary,
    }),
  ]),

  linkRow: styleVariants({ start: 'flex-start', centered: 'center' }, justifyContent => [
    resetStyles.box,
    layered({ ...typography.bodyDense, display: 'flex', justifyContent }),
  ]),

  heading: style([
    resetStyles.box,
    layered({ ...typography.voiceHeading, color: vars.text.primary }),
  ]),
  description: style([
    resetStyles.box,
    layered({ ...typography.voiceBody, color: vars.text.secondary }),
  ]),
  head: style([resetStyles.box, layered({ ...column, gap: vars.space[3] })]),
  icon: style([resetStyles.box, layered({ display: 'flex', color: vars.status.warning })]),
  text: styleVariants({ start: vars.text.primary, centered: vars.text.secondary }, color => [
    resetStyles.box,
    layered({ ...typography.body, color }),
  ]),
  note: style([resetStyles.box, layered({ ...typography.bodyDense, color: vars.text.secondary })]),
  actions: styleVariants({
    start: [resetStyles.box, layered({ ...column, gap: vars.space[4] })],
    centered: [resetStyles.box, layered({ display: 'flex', gap: vars.space[2] })],
  }),
};

globalStyle(`${entryStyles.text.start} strong`, layered(typography.bodyStrong));
