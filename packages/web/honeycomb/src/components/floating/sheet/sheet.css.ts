import { typography, vars } from '@graphql-hive/design-tokens';
import { layered } from '@graphql-hive/honeycomb-primitives/styles/layered';
import { steadyTransition } from '@graphql-hive/honeycomb-primitives/styles/motion';
import { resetStyles } from '@graphql-hive/honeycomb-primitives/styles/reset.css';
import { style } from '@vanilla-extract/css';

// Figma keeps the sheet 16px from the window's edges and draws it 540px wide.
const inset = vars.space[4];

const inner = style([
  resetStyles.box,
  layered({
    display: 'flex',
    flexDirection: 'column',
    gap: vars.space[3],
    padding: vars.space[6],
  }),
]);

const content = style([
  resetStyles.box,
  layered({ display: 'flex', flexDirection: 'column', gap: vars.space[3], minWidth: 0 }),
]);

export const sheetStyles = {
  /** The tint over the page behind a sheet: bg/underlay with a 4px blur, as Figma's Underlay. */
  underlay: style([
    resetStyles.box,
    layered({
      ...steadyTransition('opacity'),
      position: 'fixed',
      inset: 0,
      background: vars.bg.underlay,
      backdropFilter: 'blur(4px)',
      selectors: {
        '&[data-starting-style], &[data-ending-style]': { opacity: 0 },
      },
    }),
  ]),

  // Comes in from the edge it sits on.
  popup: style([
    resetStyles.box,
    layered({
      ...steadyTransition('opacity', 'transform'),
      position: 'fixed',
      insetBlock: inset,
      insetInlineEnd: inset,
      display: 'flex',
      flexDirection: 'column',
      width: `min(33.75rem, calc(100vw - 2 * ${inset}))`,
      overflow: 'hidden',
      selectors: {
        '&[data-starting-style], &[data-ending-style]': {
          opacity: 0,
          transform: `translateX(${vars.space[6]})`,
        },
        '&:dir(rtl)[data-starting-style], &:dir(rtl)[data-ending-style]': {
          transform: `translateX(calc(${vars.space[6]} * -1))`,
        },
      },
    }),
  ]),

  inner,
  innerFill: style([inner, layered({ flex: 1, minHeight: 0 })]),

  head: style([
    resetStyles.box,
    layered({ display: 'flex', alignItems: 'start', gap: vars.space[3] }),
  ]),

  title: style([
    resetStyles.box,
    layered({
      ...typography.voiceHeading,
      flex: 1,
      minWidth: 0,
      color: vars.text.primary,
      overflowWrap: 'anywhere',
    }),
  ]),

  // The 28px button hangs over the 22px title line evenly, so the title keeps its line.
  close: style([
    resetStyles.box,
    layered({
      display: 'flex',
      flex: 'none',
      alignItems: 'center',
      gap: vars.space[2],
      marginBlock: '-3px',
    }),
  ]),

  content,
  contentFill: style([content, layered({ flex: 1, minHeight: 0 })]),

  description: style([
    resetStyles.box,
    layered({ ...typography.voiceBody, color: vars.text.secondary }),
  ]),

  actions: style([
    resetStyles.box,
    layered({
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'end',
      gap: vars.space[2],
      paddingBlockStart: vars.space[2],
    }),
  ]),
};
