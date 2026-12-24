import { style, styleVariants } from '@vanilla-extract/css';

export const pagePreviewStyles = {
  frame: style({
    // Fills foundry's full-screen canvas, which centers what it holds, and doesn't grow with the page.
    alignSelf: 'stretch',
    minHeight: 0,
    overflow: 'hidden',
  }),

  /** Stand-ins for a page's blocks, tall enough together to scroll. */
  block: styleVariants({
    bar: { height: '2rem' },
    short: { height: '8rem' },
    tall: { height: '24rem' },
    rail: { height: '32rem' },
    // The bar of a page that doesn't scroll, as tall as the toolbar beside it.
    fullBar: { boxSizing: 'border-box', flex: 1, height: '2rem' },
    // Fills a pane of a page that doesn't scroll.
    pane: { flex: 1 },
    // One block in the Entry and Focus columns.
    task: { alignSelf: 'stretch', height: '20rem' },
  }),
};
