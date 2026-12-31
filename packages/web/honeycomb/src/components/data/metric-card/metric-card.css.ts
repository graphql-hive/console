import { typography, vars } from '@graphql-hive/design-tokens';
import { dotStyles } from '@graphql-hive/honeycomb-primitives/styles/dot.css';
import { layered } from '@graphql-hive/honeycomb-primitives/styles/layered';
import { resetStyles } from '@graphql-hive/honeycomb-primitives/styles/reset.css';
import { truncate } from '@graphql-hive/honeycomb-primitives/styles/truncate';
import { style, styleVariants } from '@vanilla-extract/css';

const card = style([
  resetStyles.box,
  layered({
    display: 'flex',
    flexDirection: 'column',
    minWidth: 0,
    padding: vars.space[4],
    borderRadius: vars.radius.lg,
    background: vars.bg.surface,
    boxShadow: vars.shadow.card,
  }),
]);

const label = style([
  resetStyles.box,
  layered({ ...typography.overline, ...truncate, color: vars.text.secondary }),
]);

const valueRow = style([
  resetStyles.box,
  layered({
    display: 'flex',
    alignItems: 'baseline',
    gap: vars.space[2],
    paddingBlockStart: vars.space[0.5],
  }),
]);

const value = style([resetStyles.box, layered({ ...typography.metric, color: vars.text.primary })]);

const changeBase = style([resetStyles.box, layered(typography.bodyDenseStrong)]);

const change = styleVariants({
  success: [changeBase, layered({ color: vars.status.success })],
  danger: [changeBase, layered({ color: vars.status.danger })],
  neutral: [changeBase, layered({ color: vars.text.tertiary })],
});

const chartWrap = style([
  resetStyles.box,
  layered({ display: 'block', paddingBlockStart: vars.space[2] }),
]);

const chart = style(
  layered({ display: 'block', width: '100%', height: '4rem', overflow: 'visible' }),
);

const stroke = {
  fill: 'none',
  strokeWidth: 2,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
} as const;

const line = style(layered({ ...stroke, stroke: vars.accent.line }));
const flat = style(layered({ ...stroke, stroke: vars.border.strong }));

const fadeFrom = style(layered({ stopColor: vars.accent.area, stopOpacity: 0.45 }));
const fadeTo = style(layered({ stopColor: vars.accent.area, stopOpacity: 0 }));

const barWrap = style([
  resetStyles.box,
  layered({
    display: 'block',
    paddingBlockStart: vars.space[2.5],
    paddingBlockEnd: vars.space[1.5],
  }),
]);

const bar = style([
  resetStyles.box,
  layered({
    display: 'flex',
    gap: vars.space[0.5],
    height: '0.5rem',
    borderRadius: vars.radius.full,
    overflow: 'hidden',
  }),
]);

const color = styleVariants(vars.chart, background => layered({ background }));

const segment = style([resetStyles.box, layered({ flexBasis: 0 })]);

const legend = style([resetStyles.box, layered({ display: 'flex', flexDirection: 'column' })]);

const row = style([
  resetStyles.box,
  layered({
    display: 'flex',
    alignItems: 'center',
    gap: vars.space[2],
    paddingBlock: vars.space[1.5],
  }),
]);

const dot = style([dotStyles.dot, layered({ flexGrow: 0 })]);

const series = style([
  resetStyles.box,
  layered({ ...typography.codeSmall, ...truncate, flex: 1, color: vars.text.primary }),
]);

const seriesValue = style([
  resetStyles.box,
  layered({ ...typography.bodyDense, flex: 'none', color: vars.text.primary }),
]);

export const metricCardStyles = {
  card,
  label,
  valueRow,
  value,
  change,
  chartWrap,
  chart,
  line,
  flat,
  fadeFrom,
  fadeTo,
  barWrap,
  bar,
  color,
  segment,
  legend,
  row,
  dot,
  series,
  seriesValue,
};
