import { style, styleVariants } from '@vanilla-extract/css';

export const pagePreviewStyles = {
  frame: style({
    width: '100%',
    // The canvas pads previews by 2rem on each side.
    height: 'calc(100vh - 4rem)',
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
