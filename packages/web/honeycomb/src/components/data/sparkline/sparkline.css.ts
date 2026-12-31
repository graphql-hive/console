import { vars } from '@graphql-hive/design-tokens';
import { layered } from '@graphql-hive/honeycomb-primitives/styles/layered';
import { resetStyles } from '@graphql-hive/honeycomb-primitives/styles/reset.css';
import { style, styleVariants } from '@vanilla-extract/css';

const sparkline = style([
  resetStyles.box,
  layered({ position: 'relative', display: 'inline-block', flex: 'none', height: '1.75rem' }),
]);

const svg = style(
  layered({ display: 'block', width: '100%', height: '100%', overflow: 'visible' }),
);

const stroke = {
  fill: 'none',
  strokeWidth: 1.5,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
} as const;

const line = styleVariants({
  default: layered({ ...stroke, stroke: vars.accent.line }),
  muted: layered({ ...stroke, stroke: vars.text.tertiary }),
});

const flat = styleVariants({
  default: layered({ ...stroke, stroke: vars.border.strong }),
  muted: layered({ ...stroke, stroke: vars.text.tertiary }),
});

const area = styleVariants({
  default: layered({ fill: vars.accent.area, opacity: 0.28 }),
  muted: layered({ fill: vars.text.tertiary, opacity: 0.12 }),
});

const dotBase = style([
  resetStyles.box,
  layered({
    position: 'absolute',
    insetInlineStart: '100%',
    width: '0.3125rem',
    height: '0.3125rem',
    borderRadius: vars.radius.full,
    translate: '-50% -50%',
  }),
]);

const dot = styleVariants({
  default: [dotBase, layered({ background: vars.accent.line })],
  muted: [dotBase, layered({ background: vars.text.tertiary })],
});

export const sparklineStyles = { sparkline, svg, line, flat, area, dot };
