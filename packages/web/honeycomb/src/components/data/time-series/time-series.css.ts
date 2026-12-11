import { typography, vars } from '@graphql-hive/design-tokens';
import { layered } from '@graphql-hive/honeycomb-primitives/styles/layered';
import { resetStyles } from '@graphql-hive/honeycomb-primitives/styles/reset.css';
import { style, styleVariants } from '@vanilla-extract/css';

const fills = {
  accent: vars.accent.area,
  danger: vars.status.danger,
  muted: vars.text.tertiary,
  other: vars.border.strong,
  track: vars.bg.track,
  neutral: vars.text.secondary,
  warning: vars.status.warning,
  info: vars.status.info,
  // Series 1 is always pollen, so it takes the pollen area fill.
  1: vars.accent.area,
  2: vars.chart[2],
  3: vars.chart[3],
  4: vars.chart[4],
  5: vars.chart[5],
  6: vars.chart[6],
} as const;

// Figma keeps 12px over the plot, so the top axis label clears what sits above the chart.
const root = {
  display: 'flex',
  flexDirection: 'column',
  minWidth: 0,
  paddingBlockStart: vars.space[3],
} as const;

export const timeSeriesStyles = {
  root: style([resetStyles.box, layered(root)]),

  /** Takes the height left in a flex column, such as a Block stretched to the row's height. */
  fill: style([resetStyles.box, layered({ ...root, flex: '1 1 auto' })]),

  /** Under a line, and a bar. */
  area: styleVariants(fills, fill => layered({ fill, opacity: 0.28 })),

  /** A layer of a stack: opaque enough to tell from the layer under it. */
  stackedArea: styleVariants(fills, (fill, name) =>
    layered({ fill, opacity: name === 'accent' || String(name) === '1' ? 0.28 : 0.32 }),
  ),

  barOutline: style(layered({ fill: 'none', strokeWidth: 1 })),

  dashed: style(layered({ strokeDasharray: '4 3' })),
  reference: style(layered({ opacity: 0.7 })),

  alertBand: style(layered({ fill: vars.status.danger, opacity: 0.1 })),

  threshold: styleVariants({ warning: vars.status.warning, neutral: vars.text.secondary }, stroke =>
    layered({ stroke, strokeWidth: 1, strokeDasharray: '4 3' }),
  ),

  /** Lines the legend up with the plot, past the gutter of y labels. */
  legend: style([resetStyles.box, layered({ paddingInlineStart: vars.space[12] })]),

  marker: style(layered({ strokeWidth: 1.25, strokeDasharray: '3 3' })),
  markerLabel: style(layered(typography.help)),

  heatCell: style(layered({ fill: vars.accent.area, opacity: 0.45 })),
  heatShade: style(layered({ fill: vars.accent.line })),
  heatOpens: style(layered({ cursor: 'pointer' })),
  // Clicks go through the outline to the cell under it.
  heatActive: style(
    layered({ fill: 'none', stroke: vars.text.primary, strokeWidth: 1.5, pointerEvents: 'none' }),
  ),

  tooltipRow: style([
    resetStyles.box,
    layered({ display: 'flex', alignItems: 'center', gap: vars.space[1.5] }),
  ]),

  tooltipSwatch: style([
    resetStyles.box,
    layered({ flex: 'none', width: vars.space[2.5], height: vars.space[0.5] }),
  ]),
};
