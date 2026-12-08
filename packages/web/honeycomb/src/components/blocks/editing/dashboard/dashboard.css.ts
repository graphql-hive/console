import { typography, vars } from '@graphql-hive/design-tokens';
import { focusRing } from '@graphql-hive/honeycomb-primitives/styles/focus';
import { layered } from '@graphql-hive/honeycomb-primitives/styles/layered';
import { steadyTransition, transition } from '@graphql-hive/honeycomb-primitives/styles/motion';
import { resetStyles } from '@graphql-hive/honeycomb-primitives/styles/reset.css';
import { keyframes, style, styleVariants, type StyleRule } from '@vanilla-extract/css';

// Four quarters in a wide window, two halves in a narrow one, one column on a phone.
const narrow = '(max-width: 56rem)';
const phone = '(max-width: 35rem)';

const span = (quarters: number): StyleRule => ({
  gridColumn: `span ${quarters}`,
  '@container': {
    [narrow]: { gridColumn: `span ${Math.min(quarters, 2)}` },
    [phone]: { gridColumn: 'span 1' },
  },
});

const quarters = { s: 1, m: 2, l: 3, full: 4 } as const;

const cellBase = style([
  resetStyles.box,
  layered({
    position: 'relative',
    display: 'flex',
    flexDirection: 'column',
    minWidth: 0,
    // A block slides to its new place when the layout changes.
    ...steadyTransition('transform'),
    selectors: {
      // The block being dragged leaves the grid and follows the pointer, as a raised card.
      '&[data-lifted]': {
        position: 'absolute',
        insetBlockStart: 0,
        left: 0,
        // Measured from the whole grid, not from the place the block had in it.
        gridArea: '1 / 1 / -1 / -1',
        zIndex: 2,
        borderRadius: vars.radius.lg,
        background: vars.bg.raised,
        boxShadow: vars.shadow.popover,
        pointerEvents: 'none',
        transition: 'none',
      },
    },
  }),
]);

const slotBase = style([
  resetStyles.box,
  layered({
    border: `1px dashed ${vars.accent.line}`,
    borderRadius: vars.radius.lg,
    background: vars.bg.selected,
  }),
]);

// Inside the block that is being dragged.
const lifted = '[data-lifted] &';

// Outside Edit layout. The outline and the grip stay in the page, so they fade both ways.
const off = '&[data-off]';

// The 26px grip and a little air before the first dash.
const corner = vars.space[7];

const appear = keyframes({ from: { opacity: 0 } });

const outlineBase = style([
  resetStyles.box,
  layered({
    position: 'absolute',
    border: `1px dashed ${vars.border.emphasis}`,
    borderRadius: vars.radius.lg,
    pointerEvents: 'none',
    ...steadyTransition('opacity'),
    selectors: {
      [lifted]: { display: 'none' },
      [off]: { opacity: 0 },
      // The grip takes the corner over: no dashes run behind its dots, on any surface.
      '&[data-grip]': {
        clipPath: `polygon(${corner} 0, 100% 0, 100% 100%, 0 100%, 0 ${corner})`,
      },
      '&[data-grip]:dir(rtl)': {
        clipPath: `polygon(0 0, calc(100% - ${corner}) 0, 100% ${corner}, 100% 100%, 0 100%)`,
      },
    },
  }),
]);

const gripPlaceBase = style([
  resetStyles.box,
  layered({
    position: 'absolute',
    zIndex: 1,
    display: 'flex',
    ...steadyTransition('opacity', 'visibility'),
    selectors: {
      // Hidden but still there, so the grip keeps the focus through the drag.
      [lifted]: { opacity: 0 },
      // Out of reach of Tab and of screen readers.
      [off]: { opacity: 0, visibility: 'hidden' },
    },
  }),
]);

// A panel's surface hangs outside its column, so its outline sits 12px out.
const out = `calc(${vars.space[3]} * -1)`;

export const dashboardStyles = {
  root: style([
    resetStyles.box,
    layered({
      containerType: 'inline-size',
      selectors: {
        '&[data-dragging]': { cursor: 'grabbing', userSelect: 'none' },
      },
    }),
  ]),

  grid: style([
    resetStyles.box,
    layered({
      position: 'relative',
      display: 'grid',
      gridTemplateColumns: 'repeat(4, minmax(0, 1fr))',
      columnGap: vars.space[8],
      rowGap: vars.space[12],
      '@container': {
        [narrow]: { gridTemplateColumns: 'repeat(2, minmax(0, 1fr))' },
        [phone]: { gridTemplateColumns: 'minmax(0, 1fr)' },
      },
    }),
  ]),

  cell: styleVariants(quarters, count => [cellBase, layered(span(count))]),

  /** Holds the block. As a one-cell grid it stretches the block to its row's height. */
  content: style([
    resetStyles.box,
    layered({
      display: 'grid',
      flex: 1,
      gridTemplateColumns: 'minmax(0, 1fr)',
      minWidth: 0,
      selectors: {
        // Nothing under a dragged block reacts to it.
        '[data-dragging] &': { pointerEvents: 'none' },
      },
    }),
  ]),

  slot: styleVariants(quarters, count => [slotBase, layered(span(count))]),

  outline: styleVariants({
    flush: [outlineBase, layered({ inset: 0 })],
    panel: [outlineBase, layered({ inset: out })],
  }),

  gripPlace: styleVariants({
    flush: [gripPlaceBase, layered({ insetBlockStart: 0, insetInlineStart: 0 })],
    panel: [gripPlaceBase, layered({ insetBlockStart: out, insetInlineStart: out })],
  }),

  grip: style([
    resetStyles.box,
    layered({
      ...focusRing,
      display: 'flex',
      width: '1.625rem',
      height: '1.625rem',
      padding: 0,
      border: 0,
      borderStartStartRadius: vars.radius.lg,
      background: 'none',
      color: vars.text.tertiary,
      fill: 'currentColor',
      opacity: 0.5,
      cursor: 'grab',
      // A finger on the grip drags the block, not the page.
      touchAction: 'none',
      userSelect: 'none',
      WebkitTouchCallout: 'none',
      ...transition('opacity'),
      selectors: {
        ...focusRing.selectors,
        '&:hover, &:focus-visible': { opacity: 1 },
        '&:active, [data-dragging] &': { cursor: 'grabbing' },
      },
    }),
  ]),

  add: style([
    resetStyles.box,
    layered({
      ...typography.label,
      ...focusRing,
      // Starts its own row, as an added block does.
      gridColumn: '1 / span 1',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      gap: vars.space[1.5],
      minHeight: '8.75rem',
      border: `1px dashed ${vars.border.default}`,
      borderRadius: vars.radius.lg,
      background: 'none',
      color: vars.text.secondary,
      cursor: 'pointer',
      '@media': {
        '(prefers-reduced-motion: no-preference)': {
          animation: `${appear} ${vars.motion.duration.steady} ${vars.motion.ease.authentic}`,
          transition: [`opacity ${vars.motion.duration.steady} ${vars.motion.ease.authentic}`]
            .concat(
              ['background-color', 'color'].map(
                property =>
                  `${property} ${vars.motion.duration.quick} ${vars.motion.ease.authentic}`,
              ),
            )
            .join(', '),
        },
      },
      selectors: {
        ...focusRing.selectors,
        [off]: { opacity: 0, pointerEvents: 'none' },
        '&:hover': { background: vars.bg.hover, color: vars.text.primary },
      },
    }),
  ]),

  said: style([
    resetStyles.box,
    layered({
      position: 'absolute',
      width: '1px',
      height: '1px',
      overflow: 'hidden',
      clipPath: 'inset(50%)',
      whiteSpace: 'nowrap',
    }),
  ]),
};
