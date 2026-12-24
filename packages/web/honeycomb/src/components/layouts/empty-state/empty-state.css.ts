import { typography, vars } from '@graphql-hive/design-tokens';
import { layered } from '@graphql-hive/honeycomb-primitives/styles/layered';
import { resetStyles } from '@graphql-hive/honeycomb-primitives/styles/reset.css';
import { style, styleVariants } from '@vanilla-extract/css';

const base = style([
  resetStyles.box,
  layered({
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
  }),
]);

const text = style([
  resetStyles.box,
  layered({ display: 'flex', flexDirection: 'column', maxWidth: '100%', textAlign: 'center' }),
]);

const title = style([resetStyles.box, layered({ color: vars.text.primary })]);

const body = style([resetStyles.box, layered({ color: vars.text.secondary })]);

const setUp = style([
  resetStyles.box,
  layered({ display: 'flex', flexDirection: 'column', gap: vars.space[3], maxWidth: '100%' }),
]);

export const emptyStateStyles = {
  state: styleVariants({
    page: [
      base,
      layered({ gap: vars.space[6], paddingBlock: vars.space[16], paddingInline: vars.space[8] }),
    ],
    block: [
      base,
      layered({ gap: vars.space[4], paddingBlock: vars.space[8], paddingInline: vars.space[6] }),
    ],
  }),

  textSize: styleVariants({
    page: [text, layered({ gap: vars.space[2], width: '27.5rem' })],
    block: [text, layered({ gap: vars.space[1], width: '22.5rem' })],
  }),

  titleSize: styleVariants({
    page: [title, layered(typography.title)],
    block: [title, layered(typography.heading)],
  }),

  bodySize: styleVariants({
    page: [body, layered(typography.body)],
    block: [body, layered(typography.bodyDense)],
  }),

  actions: style([
    resetStyles.box,
    layered({ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: vars.space[2] }),
  ]),

  setUpWide: style([setUp, layered({ width: '65rem', textAlign: 'start' })]),
  setUpSize: styleVariants({
    page: [setUp, layered({ width: '41rem' })],
    block: [setUp, layered({ width: '27rem' })],
  }),
};
