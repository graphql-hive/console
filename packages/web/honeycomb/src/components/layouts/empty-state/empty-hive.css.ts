import { vars } from '@graphql-hive/design-tokens';
import { layered } from '@graphql-hive/honeycomb-primitives/styles/layered';
import { keyframes, style, styleVariants } from '@vanilla-extract/css';
import { bee as frames, rest, sweat } from './hive-frames';

const total = frames.reduce((sum, [, , seconds]) => sum + seconds, 0);

// The start of each frame, as a share of the loop.
const starts = frames.reduce<number[]>(
  (all, [, , seconds], index) => [...all, (all[index] ?? 0) + seconds / total],
  [0],
);

// Two keyframes can't share a percentage, so a frame that takes no time starts a hair later.
const at = (index: number, nudge = 0) => `${((starts[index] ?? 1) * 100 + nudge).toFixed(3)}%`;

const move = (x: number, y: number) => `translate(${x}px, ${y}px)`;

const flight = keyframes({
  ...Object.fromEntries(
    frames.map(([x, y, , ease], index) => [
      at(index),
      { transform: move(x, y), animationTimingFunction: ease },
    ]),
  ),
  '100%': { transform: move(frames[0]![0], frames[0]![1]) },
});

const hidden = { transform: move(0, 0), opacity: 0 };

const burst = sweat.map(({ shown, gone }) =>
  keyframes({
    '0%': hidden,
    ...Object.fromEntries(
      rest.bursts.flatMap(start => [
        [at(start), { ...hidden, animationTimingFunction: 'ease-out' }],
        [
          at(start + 1),
          { transform: move(shown[0], shown[1]), opacity: 1, animationTimingFunction: 'ease-out' },
        ],
        [at(start + 2), { transform: move(gone[0], gone[1]), opacity: 0 }],
        [at(start + 2, 0.01), hidden],
      ]),
    ),
    '100%': hidden,
  }),
);

const loop = (name: string) => ({
  '@media': {
    '(prefers-reduced-motion: no-preference)': {
      animation: `${name} ${total.toFixed(3)}s linear infinite`,
    },
  },
});

/** Still at its first frame for people who asked for less motion. */
const bee = style(
  layered({
    fill: vars.meadow.honey,
    transform: move(frames[0]![0], frames[0]![1]),
    ...loop(flight),
  }),
);

const drop = layered({ fill: vars.text.secondary, opacity: 0 });

export const emptyHiveStyles = {
  hive: style(layered({ display: 'block', flex: 'none', shapeRendering: 'crispEdges' })),

  size: styleVariants({
    page: layered({ width: '13.5rem', height: '9rem' }),
    block: layered({ width: '6.75rem', height: '4.5rem' }),
  }),

  tone: styleVariants({
    light: layered({ fill: vars.bg.surface }),
    mid: layered({ fill: vars.border.strong }),
    dark: layered({ fill: vars.text.secondary }),
  }),

  bee,
  drops: burst.map(name => style([drop, layered(loop(name))])),
};
