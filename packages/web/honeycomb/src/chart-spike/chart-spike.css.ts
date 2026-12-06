import { typography, vars } from '@graphql-hive/design-tokens';
import { style, styleVariants } from '@vanilla-extract/css';
import { focusRing } from '../styles/focus';
import { layered } from '../styles/layered';
import { resetStyles } from '../styles/reset.css';

const chart = style([
  resetStyles.box,
  layered({
    position: 'relative',
    width: '100%',
    borderRadius: vars.radius.xs,
    ...focusRing,
  }),
]);

const svg = style(layered({ display: 'block', overflow: 'visible' }));

const grid = style(layered({ fill: vars.border.subtle }));
const baseline = style(layered({ fill: vars.border.default }));

const axisLabel = style(layered({ ...typography.codeSmall, fill: vars.text.tertiary }));

const line = styleVariants({
  accent: layered({
    fill: 'none',
    stroke: vars.accent.line,
    strokeWidth: 1.5,
    strokeLinejoin: 'round',
  }),
  danger: layered({
    fill: 'none',
    stroke: vars.status.danger,
    strokeWidth: 1.5,
    strokeLinejoin: 'round',
  }),
});

const area = style(layered({ fill: vars.accent.area, opacity: 0.28 }));

const dot = styleVariants({
  accent: layered({ fill: vars.accent.line, stroke: vars.bg.canvas, strokeWidth: 1.5 }),
  danger: layered({ fill: vars.status.danger, stroke: vars.bg.canvas, strokeWidth: 1.5 }),
});

const bandEdge = style(
  layered({ stroke: vars.border.strong, strokeWidth: 1, strokeDasharray: '3 3' }),
);

const noteRule = style(layered({ fill: vars.text.tertiary }));
const noteDot = style(layered({ fill: vars.text.primary }));
const noteTitle = style(layered({ ...typography.help, fill: vars.text.primary }));
const noteDetail = style(layered({ ...typography.help, fill: vars.text.tertiary }));

const crosshair = style(layered({ stroke: vars.border.strong, strokeWidth: 1 }));

const hit = style(layered({ fill: 'transparent' }));

const tooltip = style([
  resetStyles.box,
  layered({
    ...typography.help,
    position: 'absolute',
    top: 0,
    left: 0,
    display: 'flex',
    flexDirection: 'column',
    gap: vars.space[0.5],
    paddingBlock: vars.space[2],
    paddingInline: vars.space[2.5],
    borderRadius: vars.radius.md,
    background: vars.fill.inverse,
    color: vars.on.inverse,
    whiteSpace: 'nowrap',
    pointerEvents: 'none',
  }),
]);

const heatCell = style(layered({ fill: vars.accent.area, opacity: 0.45 }));
const heatShade = style(layered({ fill: vars.accent.line }));
const heatActive = style(layered({ fill: 'none', stroke: vars.text.primary, strokeWidth: 1.5 }));

const visuallyHidden = style(
  layered({
    position: 'absolute',
    width: '1px',
    height: '1px',
    overflow: 'hidden',
    clipPath: 'inset(50%)',
    whiteSpace: 'nowrap',
  }),
);

export const chartSpikeStyles = {
  chart,
  svg,
  grid,
  baseline,
  axisLabel,
  line,
  area,
  dot,
  bandEdge,
  noteRule,
  noteDot,
  noteTitle,
  noteDetail,
  crosshair,
  hit,
  tooltip,
  heatCell,
  heatShade,
  heatActive,
  visuallyHidden,
};
