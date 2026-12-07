import { typography, vars } from '@graphql-hive/design-tokens';
import { style, styleVariants } from '@vanilla-extract/css';
import { layered } from '../styles/layered';
import { resetStyles } from '../styles/reset.css';

const stat = style([
  resetStyles.box,
  layered({ display: 'flex', flexDirection: 'column', gap: vars.space[1], minWidth: 0 }),
]);

const inline = style([
  resetStyles.box,
  layered({
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'baseline',
    columnGap: vars.space[1.5],
    rowGap: vars.space[0.5],
    minWidth: 0,
  }),
]);

const label = style([
  resetStyles.box,
  layered({ ...typography.bodyDense, color: vars.text.secondary }),
]);

const value = style([resetStyles.box, layered({ ...typography.metric, color: vars.text.primary })]);

const delta = style([
  resetStyles.box,
  layered({ display: 'flex', flexDirection: 'column', gap: vars.space[0.5] }),
]);

const changeBase = style([resetStyles.box, layered(typography.label)]);

const change = styleVariants({
  success: [changeBase, layered({ color: vars.status.success })],
  danger: [changeBase, layered({ color: vars.status.danger })],
  neutral: [changeBase, layered({ color: vars.text.tertiary })],
});

const caption = style([
  resetStyles.box,
  layered({ ...typography.help, color: vars.text.tertiary }),
]);

export const statStyles = { stat, inline, label, value, delta, change, caption };
