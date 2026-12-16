import { typography, vars } from '@graphql-hive/design-tokens';
import { edge } from '@graphql-hive/honeycomb-primitives/styles/edge';
import { focusRing } from '@graphql-hive/honeycomb-primitives/styles/focus';
import { layered } from '@graphql-hive/honeycomb-primitives/styles/layered';
import { transition } from '@graphql-hive/honeycomb-primitives/styles/motion';
import { resetStyles } from '@graphql-hive/honeycomb-primitives/styles/reset.css';
import { truncate } from '@graphql-hive/honeycomb-primitives/styles/truncate';
import { style } from '@vanilla-extract/css';

const header = style([
  resetStyles.box,
  layered({
    display: 'flex',
    alignItems: 'center',
    gap: vars.space[1.5],
    height: '1.875rem',
    paddingInline: vars.space[2.5],
    borderRadius: vars.radius.md,
    outline: '2px solid transparent',
    outlineOffset: '-2px',
    userSelect: 'none',
    selectors: {
      '[data-dragging] &': { cursor: 'grabbing' },
      '&:has(> button:first-child:focus-visible)': { outlineColor: vars.focus.ring },
    },
  }),
]);

const headerText = { ...typography.overline, color: vars.text.secondary };

const nameBox = {
  ...headerText,
  gridArea: '1 / 1',
  minWidth: '3rem',
  paddingBlock: vars.space[0.5],
  paddingInline: vars.space[1.5],
};

/** On top of the Menu's row. */
const pin = style([
  layered({
    ...transition('background-color', 'box-shadow', 'opacity'),
    selectors: {
      '&[data-dragging]': { opacity: 0.5 },
      '[data-dragging] &': { cursor: 'grabbing' },
    },
  }),
]);

export const pinsStyles = {
  /** While a pin or a group is dragged, the whole view shows the closed hand and selects no text. */
  view: style([
    resetStyles.box,
    layered({
      selectors: {
        '&[data-dragging]': { cursor: 'grabbing', userSelect: 'none' },
      },
    }),
  ]),

  /** The copy of a row or a header that follows the pointer. */
  ghost: style([
    resetStyles.box,
    layered({
      position: 'fixed',
      insetBlockStart: 0,
      left: 0,
      zIndex: 1,
      borderRadius: vars.radius.md,
      background: vars.bg.raised,
      boxShadow: vars.shadow.popover,
      pointerEvents: 'none',
    }),
  ]),

  controls: style([
    resetStyles.box,
    layered({
      display: 'flex',
      flex: 'none',
      alignItems: 'center',
      gap: vars.space[2],
      paddingBlock: vars.space[2.5],
      paddingInline: vars.space[4],
      borderBottom: `1px solid ${vars.border.subtle}`,
    }),
  ]),

  showBy: style([resetStyles.box, layered({ ...typography.help, color: vars.text.secondary })]),

  spacer: style([resetStyles.box, layered({ flex: 1 })]),

  listScroll: style(layered({ maxHeight: '38rem' })),

  list: style([
    resetStyles.box,
    layered({
      display: 'flex',
      flexDirection: 'column',
      gap: vars.space[2],
      paddingBlock: `${vars.space[1]} ${vars.space[2]}`,
      paddingInline: vars.space[2],
    }),
  ]),

  // On top of the Menu's highlight group: the edge, and no padding above the header.
  card: style([
    resetStyles.box,
    layered({
      flex: 'none',
      gap: vars.space[0.5],
      ...transition('box-shadow', 'opacity'),
      paddingBlockStart: 0,
      boxShadow: edge(vars.border.subtle),
      selectors: {
        // The padding under the header is for the rows.
        '&[data-collapsed]': { paddingBlockEnd: 0 },
        '&[data-drop-target]': { boxShadow: `inset 0 0 0 2px ${vars.focus.ring}` },
        '&[data-dragging]': { opacity: 0.5 },
      },
    }),
  ]),

  header,

  toggle: style([
    resetStyles.box,
    layered({
      ...headerText,
      display: 'flex',
      flex: 1,
      alignItems: 'center',
      alignSelf: 'stretch',
      gap: vars.space[1.5],
      minWidth: 0,
      outline: 0,
      textAlign: 'start',
      cursor: 'pointer',
      selectors: { '[data-dragging] &': { cursor: 'grabbing' } },
    }),
  ]),

  fixedName: style([
    resetStyles.box,
    layered({
      ...headerText,
      display: 'flex',
      flex: 1,
      alignItems: 'center',
      gap: vars.space[1.5],
    }),
  ]),

  // Where a group has its caret, so every header's name starts at the same place.
  caret: style([
    resetStyles.box,
    layered({ display: 'flex', flex: 'none', width: '0.75rem', color: vars.text.secondary }),
  ]),

  name: style([resetStyles.box, layered(truncate)]),

  // The field is as wide as its text: a hidden copy of the text sizes the box they share.
  nameSizer: style([resetStyles.box, layered({ display: 'inline-grid', minWidth: 0 })]),

  nameMirror: style([
    resetStyles.box,
    layered({ ...nameBox, visibility: 'hidden', whiteSpace: 'pre' }),
  ]),

  nameField: style([
    resetStyles.box,
    layered({
      ...nameBox,
      width: '100%',
      borderRadius: vars.radius.xs,
      outline: 0,
      background: vars.bg.raised,
      boxShadow: edge(vars.focus.ring),
      selectors: {
        '&::selection': { background: vars.focus.ring, color: vars.bg.raised },
      },
    }),
  ]),

  more: style([
    resetStyles.box,
    layered({
      ...focusRing,
      ...transition('opacity'),
      display: 'flex',
      flex: 'none',
      borderRadius: vars.radius.xs,
      color: vars.text.secondary,
      opacity: 0.35,
      cursor: 'pointer',
      selectors: {
        ...focusRing.selectors,
        [`${header}:hover &, ${header}:focus-within &, &[data-popup-open]`]: { opacity: 1 },
      },
    }),
  ]),

  rows: style([
    resetStyles.box,
    layered({ display: 'flex', flexDirection: 'column', gap: vars.space[0.5] }),
  ]),

  pin,

  /** Where a dragged pin would land. */
  insertion: style([
    resetStyles.box,
    layered({ flex: 'none', height: '2px', background: vars.focus.ring }),
  ]),

  /** Where a dragged group would land: centered in the gap between two cards, taking no room. */
  groupInsertion: style([
    resetStyles.box,
    layered({
      flex: 'none',
      height: '2px',
      marginBlock: `calc((${vars.space[2]} + 2px) / -2)`,
      background: vars.focus.ring,
    }),
  ]),

  // The pointer is on a pin that can be dragged. A pin the keyboard is on keeps its icon.
  leadIcon: style([
    resetStyles.box,
    layered({
      display: 'flex',
      selectors: {
        [`${pin}[data-movable]:is([data-highlighted], [data-dragging]) &`]: { display: 'none' },
        [`[data-keyboard] ${pin}[data-movable][data-highlighted]:not([data-dragging]) &`]: {
          display: 'flex',
        },
      },
      // Without hover the grip is always there, so a finger has something to drag by.
      '@media': {
        '(hover: none)': { selectors: { [`${pin}[data-movable] &`]: { display: 'none' } } },
      },
    }),
  ]),

  /** Takes the icon's place on a hovered pin that can be dragged. The only place a drag starts. */
  grip: style([
    resetStyles.box,
    layered({
      display: 'none',
      cursor: 'grab',
      // A finger on the grip drags the pin, not the list.
      touchAction: 'none',
      selectors: {
        [`${pin}[data-movable]:is([data-highlighted], [data-dragging]) &`]: { display: 'flex' },
        [`[data-keyboard] ${pin}[data-movable][data-highlighted]:not([data-dragging]) &`]: {
          display: 'none',
        },
        '&:active, [data-dragging] &': { cursor: 'grabbing' },
      },
      '@media': {
        '(hover: none)': { selectors: { [`${pin}[data-movable] &`]: { display: 'flex' } } },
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

  dropArea: style([
    resetStyles.box,
    layered({
      ...typography.bodyDense,
      paddingBlock: vars.space[3],
      border: `1px dashed ${vars.border.default}`,
      borderRadius: vars.radius.md,
      color: vars.text.tertiary,
      textAlign: 'center',
    }),
  ]),
};
