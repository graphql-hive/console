import { typography, vars } from '@graphql-hive/design-tokens';
import { layered } from '@graphql-hive/honeycomb-primitives/styles/layered';
import { resetStyles } from '@graphql-hive/honeycomb-primitives/styles/reset.css';
import { style, styleVariants } from '@vanilla-extract/css';

const stat = styleVariants({ m: vars.space[0.5], s: vars.space[0.5] }, gap => [
  resetStyles.box,
  layered({ display: 'flex', flexDirection: 'column', gap, minWidth: 0 }),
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
  layered({ ...typography.voiceBody, color: vars.text.secondary }),
]);

const value = styleVariants({ m: typography.voiceMetric, s: typography.voiceTitle }, type => [
  resetStyles.box,
  layered({ ...type, color: vars.text.primary }),
]);

const delta = style([
  resetStyles.box,
  layered({
    display: 'flex',
    flexDirection: 'column',
    gap: vars.space[0.5],
    marginBlockStart: vars.space[0.5],
  }),
]);

const changeBase = style([resetStyles.box, layered(typography.label)]);

const change = styleVariants({
  success: [changeBase, layered({ color: vars.status.success })],
  danger: [changeBase, layered({ color: vars.status.danger })],
  neutral: [changeBase, layered({ color: vars.text.tertiary })],
});

const caption = styleVariants({ m: typography.help, s: typography.label }, type => [
  resetStyles.box,
  layered({ ...type, color: vars.text.tertiary }),
]);

export const statStyles = { stat, inline, label, value, delta, change, caption };
