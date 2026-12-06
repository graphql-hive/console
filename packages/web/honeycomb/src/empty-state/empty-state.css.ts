import { typography, vars } from '@graphql-hive/design-tokens';
import { style, styleVariants } from '@vanilla-extract/css';
import { layered } from '../styles/layered';
import { resetStyles } from '../styles/reset.css';

const base = style([
  resetStyles.box,
  layered({
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
  }),
]);

const state = styleVariants({
  page: [
    base,
    layered({ gap: vars.space[6], paddingBlock: vars.space[16], paddingInline: vars.space[8] }),
  ],
  block: [
    base,
    layered({ gap: vars.space[4], paddingBlock: vars.space[8], paddingInline: vars.space[6] }),
  ],
});

const text = style([
  resetStyles.box,
  layered({ display: 'flex', flexDirection: 'column', maxWidth: '100%', textAlign: 'center' }),
]);

const textSize = styleVariants({
  page: [text, layered({ gap: vars.space[2], width: '27.5rem' })],
  block: [text, layered({ gap: vars.space[1], width: '22.5rem' })],
});

const title = style([resetStyles.box, layered({ color: vars.text.primary })]);

const titleSize = styleVariants({
  page: [title, layered(typography.title)],
  block: [title, layered(typography.heading)],
});

const body = style([resetStyles.box, layered({ color: vars.text.secondary })]);

const bodySize = styleVariants({
  page: [body, layered(typography.body)],
  block: [body, layered(typography.bodyDense)],
});

const actions = style([
  resetStyles.box,
  layered({ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: vars.space[2] }),
]);

const setUp = style([
  resetStyles.box,
  layered({ display: 'flex', flexDirection: 'column', gap: vars.space[3], maxWidth: '100%' }),
]);

const setUpSize = styleVariants({
  page: [setUp, layered({ width: '41rem' })],
  block: [setUp, layered({ width: '27rem' })],
});

export const emptyStateStyles = { state, textSize, titleSize, bodySize, actions, setUpSize };
