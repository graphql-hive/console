import { typography, vars } from '@graphql-hive/design-tokens';
import { focusRing } from '@graphql-hive/honeycomb-primitives/styles/focus';
import { layered } from '@graphql-hive/honeycomb-primitives/styles/layered';
import { resetStyles } from '@graphql-hive/honeycomb-primitives/styles/reset.css';
import { style } from '@vanilla-extract/css';

export const chartStyles = {
  frame: style([
    resetStyles.box,
    layered({
      ...focusRing,
      position: 'relative',
      width: '100%',
      borderRadius: vars.radius.xs,
      selectors: { ...focusRing.selectors },
    }),
  ]),

  svg: style(layered({ display: 'block', overflow: 'visible' })),

  /** A frame that grows into the height left in its column. Its drawing is taken out of the flow so the frame can shrink again. */
  fill: style(layered({ flex: '1 1 auto' })),
  fillSvg: style(layered({ position: 'absolute', top: 0, left: 0 })),

  grid: style(layered({ fill: vars.border.subtle })),
  baseline: style(layered({ fill: vars.border.default })),
  axisLabel: style(layered({ ...typography.codeSmall, fill: vars.text.tertiary })),

  line: style(layered({ fill: 'none', strokeWidth: 1.5, strokeLinejoin: 'round' })),
  /** The dot on the active point. It takes a series fill. */
  point: style(layered({ stroke: vars.bg.canvas, strokeWidth: 1.5 })),

  bandEdge: style(layered({ stroke: vars.border.strong, strokeWidth: 1, strokeDasharray: '3 3' })),

  noteRule: style(layered({ fill: vars.text.tertiary })),
  noteDot: style(layered({ fill: vars.text.primary })),
  noteTitle: style(layered({ ...typography.help, fill: vars.text.primary })),
  noteDetail: style(layered({ ...typography.help, fill: vars.text.tertiary })),

  crosshair: style(layered({ stroke: vars.border.strong, strokeWidth: 1 })),
  hit: style(layered({ fill: 'transparent' })),

  tooltip: style([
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
  ]),

  visuallyHidden: style(
    layered({
      position: 'absolute',
      width: '1px',
      height: '1px',
      overflow: 'hidden',
      clipPath: 'inset(50%)',
      whiteSpace: 'nowrap',
    }),
  ),
};
