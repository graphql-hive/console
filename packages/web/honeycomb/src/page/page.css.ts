import { vars } from '@graphql-hive/design-tokens';
import { style, styleVariants } from '@vanilla-extract/css';
import { layered } from '../styles/layered';
import { resetStyles } from '../styles/reset.css';

const page = style([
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
]);

const body = style([
  resetStyles.box,
  layered({ display: 'flex', flex: 1, minHeight: 0, paddingInlineStart: vars.space[3] }),
]);

const navBase = style([resetStyles.box, layered({ flex: 'none', paddingBlock: vars.space[4] })]);

const nav = styleVariants({
  hug: [navBase],
  // Page / Article keeps the Sidebar's room when it collapses, so the reading column stays put.
  fixed: [navBase, layered({ width: '11rem' })],
});

const scrollerBase = style([
  resetStyles.box,
  // A size container, so the Rail can be as tall as the scroller and no taller.
  layered({ flex: 1, minWidth: 0, overflowY: 'auto', containerType: 'size' }),
]);

/** The only part that scrolls. It runs to the window's edge, so the scrollbar sits there. */
const scroller = styleVariants({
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
});

const main = style([
  resetStyles.box,
  layered({
    display: 'flex',
    flexDirection: 'column',
    gap: vars.space[2],
    paddingBlockEnd: vars.space[20],
  }),
]);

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

const toolbar = style([resetStyles.box, layered({ display: 'flex', pointerEvents: 'auto' })]);

const stack = { display: 'flex', flexDirection: 'column', minWidth: 0 } as const;

const headRowBase = style([resetStyles.box, layered({ ...stack, gap: vars.space[7] })]);

const headRow = styleVariants({
  wide: [headRowBase, layered({ paddingBlockEnd: vars.space[4] })],
  article: [headRowBase, layered({ paddingBlockEnd: vars.space[6] })],
  rail: [headRowBase, layered({ paddingBlockEnd: vars.space[4] })],
});

const content = style([resetStyles.box, layered({ ...stack, gap: vars.space[12] })]);

/** The reading column and its notes, kept together when the window is wider than the design. */
const articleColumns = style([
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
]);

const centeredColumns = style([
  resetStyles.box,
  layered({ display: 'flex', justifyContent: 'center' }),
]);

const articleMain = style([resetStyles.box, layered({ ...stack, flex: '0 1 47.5rem' })]);

const notes = style([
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
]);

const railColumns = style([
  resetStyles.box,
  layered({
    display: 'flex',
    gap: vars.space[12],
    '@container': {
      '(max-width: 50rem)': { flexDirection: 'column' },
    },
  }),
]);

/** Stays in view while the content scrolls, and scrolls on its own when taller than the window. */
const rail = style([
  resetStyles.box,
  layered({
    ...stack,
    position: 'sticky',
    insetBlockStart: 0,
    alignSelf: 'flex-start',
    flex: 'none',
    width: '17rem',
    maxHeight: `calc(100cqb - ${vars.space[2]})`,
    overflowY: 'auto',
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
]);

const railContent = style([resetStyles.box, layered({ ...stack, flex: 1, gap: vars.space[12] })]);

export const pageStyles = {
  page,
  body,
  nav,
  scroller,
  main,
  toolbarRow,
  toolbar,
  headRow,
  content,
  articleColumns,
  centeredColumns,
  articleMain,
  notes,
  railColumns,
  rail,
  railContent,
};
