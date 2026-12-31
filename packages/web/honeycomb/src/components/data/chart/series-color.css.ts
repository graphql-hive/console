import { vars } from '@graphql-hive/design-tokens';
import { layered } from '@graphql-hive/honeycomb-primitives/styles/layered';
import { styleVariants } from '@vanilla-extract/css';

const colors = {
  accent: vars.accent.line,
  danger: vars.status.danger,
  /** A reference series, such as p99 beside p95. */
  muted: vars.text.tertiary,
  /** Everything past the sixth series, grouped. */
  other: vars.border.strong,
  /** What a filter leaves out, behind what it keeps. */
  track: vars.bg.track,
  /** A limit, and a threshold an alert watches. */
  neutral: vars.text.secondary,
  warning: vars.status.warning,
  info: vars.status.info,
  1: vars.chart[1],
  2: vars.chart[2],
  3: vars.chart[3],
  4: vars.chart[4],
  5: vars.chart[5],
  6: vars.chart[6],
} as const;

export type SeriesColor = keyof typeof colors;

export const seriesColorStyles = {
  stroke: styleVariants(colors, stroke => layered({ stroke })),
  fill: styleVariants(colors, fill => layered({ fill })),
  background: styleVariants(colors, background => layered({ background })),
};
