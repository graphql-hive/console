import { typography, vars } from '@graphql-hive/design-tokens';
import { layered } from '@graphql-hive/honeycomb-primitives/styles/layered';
import { resetStyles } from '@graphql-hive/honeycomb-primitives/styles/reset.css';
import { style, styleVariants } from '@vanilla-extract/css';

const navBase = style([resetStyles.box, layered({ flex: 'none', paddingBlock: vars.space[4] })]);

const scrollerBase = style([
  resetStyles.box,
  // A size container, so the Rail can be as tall as the scroller and no taller.
  layered({ containerType: 'size' }),
]);

// The Header's height, which the Focus top bar shares.
const bar = '3.5rem';

const stack = { display: 'flex', flexDirection: 'column', minWidth: 0 } as const;

const body = style([
  resetStyles.box,
  layered({ display: 'flex', flex: 1, minHeight: 0, paddingInlineStart: vars.space[3] }),
]);

const sidebarRoom = '11rem';

// The page layout under the Shell names itself on its root, so the Shell's columns follow it with
// no state. While a route is pending React keeps the page before it in the document, hidden with
// an inline display: none, and that one doesn't count.
const onPage = (layout: 'full'): string =>
  `${body}:has([data-hc-page='${layout}']:not([style*='display: none']))`;

const headRowBase = style([resetStyles.box, layered({ ...stack, gap: vars.space[7] })]);

/** Stays under the Header while the page scrolls beneath it. Only the toolbar takes clicks. */
const toolbarRow = style([
  resetStyles.box,
  layered({
    position: 'sticky',
    // Sticky offsets start inside the scroller's padding, so 0 holds the row that padding under the Header.
    insetBlockStart: 0,
    zIndex: 1,
    display: 'flex',
    flex: 'none',
    justifyContent: 'flex-end',
    minHeight: '2rem',
    pointerEvents: 'none',
  }),
]);

export const pageStyles = {
  page: style([
    resetStyles.box,
    layered({
      display: 'flex',
      flexDirection: 'column',
      height: '100%',
      minHeight: 0,
      // Keeps the sticky toolbar's layer inside the page, under the panels and dialogs that open over it.
      isolation: 'isolate',
      background: vars.bg.canvas,
    }),
  ]),

  body,

  /** The Sidebar's column. The page layout beside it says how it is kept. */
  nav: style([
    navBase,
    layered({
      selectors: {
        [`${onPage('full')} > &`]: { marginInlineEnd: vars.space[3] },
      },
    }),
  ]),

  /** The Sidebar's room under a Header with no Sidebar. */
  navRoom: style([
    navBase,
    layered({
      width: sidebarRoom,
      selectors: { [`${onPage('full')} > &`]: { display: 'none' } },
    }),
  ]),

  /** The only part that scrolls. It runs to the window's edge, so the scrollbar sits there. */
  scrollArea: style(layered({ flex: 1, minWidth: 0 })),

  scroller: styleVariants({
    chrome: [
      scrollerBase,
      layered({
        paddingBlockStart: vars.space[2],
        paddingInline: `${vars.space[8]} ${vars.space[10]}`,
      }),
    ],
    bare: [
      scrollerBase,
      layered({ paddingBlockStart: vars.space[6], paddingInline: vars.space[12] }),
    ],
    bareWide: [
      scrollerBase,
      layered({ paddingBlockStart: vars.space[2], paddingInline: vars.space[10] }),
    ],
  }),

  main: style([
    resetStyles.box,
    layered({
      display: 'flex',
      flexDirection: 'column',
      gap: vars.space[2],
      paddingBlockEnd: vars.space[20],
    }),
  ]),

  toolbarRow,

  toolbar: style([resetStyles.box, layered({ display: 'flex', pointerEvents: 'auto' })]),

  /** The close button's row on a page outside the Shell. A wide page's head starts 28px under the button. */
  closeRow: styleVariants({
    article: [toolbarRow],
    wide: [toolbarRow, layered({ marginBlockEnd: vars.space[4] })],
  }),

  headRow: styleVariants({
    wide: [headRowBase, layered({ paddingBlockEnd: vars.space[4] })],
    article: [headRowBase, layered({ paddingBlockEnd: vars.space[6] })],
    rail: [headRowBase, layered({ paddingBlockEnd: vars.space[4] })],
  }),

  content: style([resetStyles.box, layered({ ...stack, gap: vars.space[12] })]),

  withAside: style([
    resetStyles.box,
    layered({
      display: 'flex',
      alignItems: 'flex-start',
      gap: vars.space[8],
      '@container': {
        '(max-width: 50rem)': { flexDirection: 'column', alignItems: 'stretch' },
      },
    }),
  ]),
  beside: style([
    resetStyles.box,
    layered({ ...stack, flex: 1, gap: vars.space[12], minWidth: 0 }),
  ]),
  aside: style([
    resetStyles.box,
    layered({
      ...stack,
      flex: 'none',
      gap: vars.space[6],
      width: '18.8125rem',
      selectors: {
        '&[data-wide]': { width: '23.75rem' },
        // Under the toolbar's row, which stays at the top of the scroller.
        '&[data-half]': {
          position: 'sticky',
          top: vars.space[12],
          flex: 1,
          gap: vars.space[7],
          width: 'auto',
          minWidth: 0,
        },
      },
      '@container': {
        '(max-width: 50rem)': {
          width: 'auto',
          selectors: {
            '&[data-wide]': { width: 'auto' },
            '&[data-half]': { position: 'static', flex: 'none' },
          },
        },
      },
    }),
  ]),

  /** The reading column and its notes, kept together when the window is wider than the design. */
  articleColumns: style([
    resetStyles.box,
    layered({
      display: 'flex',
      justifyContent: 'space-between',
      gap: vars.space[12],
      maxWidth: '73.75rem',
      '@container': {
        '(max-width: 67rem)': { flexDirection: 'column' },
      },
    }),
  ]),

  centeredColumns: style([resetStyles.box, layered({ display: 'flex', justifyContent: 'center' })]),

  articleMain: style([resetStyles.box, layered({ ...stack, flex: '0 1 47.5rem' })]),

  notes: style([
    resetStyles.box,
    layered({
      ...stack,
      flex: 'none',
      gap: vars.space[10],
      width: '16.5rem',
      '@container': {
        '(max-width: 67rem)': { width: 'auto' },
      },
    }),
  ]),

  railColumns: style([
    resetStyles.box,
    layered({
      display: 'flex',
      gap: vars.space[12],
      '@container': {
        '(max-width: 50rem)': { flexDirection: 'column' },
      },
    }),
  ]),

  /** Stays in view while the content scrolls, and scrolls on its own when taller than the window. */
  rail: style([
    resetStyles.box,
    layered({
      ...stack,
      position: 'sticky',
      insetBlockStart: 0,
      alignSelf: 'flex-start',
      flex: 'none',
      width: '17rem',
      maxHeight: `calc(100cqb - ${vars.space[2]})`,
      '@container': {
        '(max-width: 50rem)': {
          position: 'static',
          alignSelf: 'stretch',
          width: 'auto',
          maxHeight: 'none',
          overflowY: 'visible',
        },
      },
    }),
  ]),

  railContent: style([resetStyles.box, layered({ ...stack, flex: 1, gap: vars.space[12] })]),

  fullMain: style([
    resetStyles.box,
    layered({
      ...stack,
      flex: 1,
      gap: vars.space[3],
      minHeight: 0,
      paddingBlock: `${vars.space[2]} ${vars.space[4]}`,
      paddingInlineEnd: vars.space[4],
    }),
  ]),

  fullBarRow: style([
    resetStyles.box,
    layered({
      display: 'flex',
      flex: 'none',
      alignItems: 'center',
      gap: vars.space[4],
      minHeight: '2rem',
    }),
  ]),

  fullBar: style([
    resetStyles.box,
    layered({ display: 'flex', flex: 1, alignItems: 'center', gap: vars.space[3], minWidth: 0 }),
  ]),

  fullContent: style([
    resetStyles.box,
    layered({ display: 'flex', flex: 1, gap: vars.space[2], minWidth: 0, minHeight: 0 }),
  ]),

  focusBar: style([
    resetStyles.box,
    layered({
      display: 'flex',
      flex: 'none',
      alignItems: 'center',
      gap: vars.space[4],
      height: bar,
      paddingInline: `${vars.space[7]} ${vars.space[10]}`,
      color: vars.text.primary,
    }),
  ]),

  focusAccount: style([
    resetStyles.box,
    layered({
      display: 'flex',
      alignItems: 'center',
      gap: vars.space[3],
      minWidth: 0,
      marginInlineStart: 'auto',
    }),
  ]),

  focusEmail: style([
    resetStyles.box,
    layered({
      ...typography.bodyDense,
      minWidth: 0,
      overflow: 'hidden',
      color: vars.text.secondary,
      textOverflow: 'ellipsis',
      whiteSpace: 'nowrap',
    }),
  ]),

  focusBody: style([
    resetStyles.box,
    layered({
      display: 'flex',
      flex: 1,
      minHeight: 0,
      // As much room under the content as the bar takes above it, so it centers on the window.
      paddingBlockEnd: bar,
      paddingInline: vars.space[10],
      overflowY: 'auto',
    }),
  ]),

  focusContent: style([
    resetStyles.box,
    layered({
      ...stack,
      alignItems: 'center',
      gap: vars.space[4],
      width: '30rem',
      maxWidth: '100%',
      margin: 'auto',
    }),
  ]),

  entry: style([
    resetStyles.box,
    layered({
      display: 'flex',
      height: '100%',
      minHeight: 0,
      containerType: 'inline-size',
      background: vars.bg.canvas,
    }),
  ]),

  brand: style([
    resetStyles.box,
    layered({
      ...stack,
      flex: 'none',
      alignItems: 'start',
      justifyContent: 'space-between',
      width: '30rem',
      padding: vars.space[10],
      borderInlineEnd: `1px solid ${vars.border.subtle}`,
      background: vars.bg.inset,
      color: vars.text.primary,
      '@container': {
        '(max-width: 63.9375rem)': { display: 'none' },
      },
    }),
  ]),

  pitch: style([resetStyles.box, layered({ ...stack, gap: vars.space[4] })]),

  pitchTitle: style([
    resetStyles.box,
    layered({ ...typography.voiceDisplay, color: vars.text.primary }),
  ]),

  pitchBody: style([
    resetStyles.box,
    layered({ ...typography.voiceBody, color: vars.text.secondary }),
  ]),

  brandLinks: style([
    resetStyles.box,
    layered({ display: 'flex', flexWrap: 'wrap', gap: vars.space[6] }),
  ]),

  entryMain: style([
    resetStyles.box,
    layered({
      display: 'flex',
      flex: 1,
      minWidth: 0,
      minHeight: 0,
      padding: vars.space[12],
      overflowY: 'auto',
    }),
  ]),

  entryContent: style([
    resetStyles.box,
    layered({ ...stack, width: '25rem', maxWidth: '100%', margin: 'auto' }),
  ]),
};
