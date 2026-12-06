import { style, styleVariants } from '@vanilla-extract/css';

const frame = style({
  width: '100%',
  // The canvas pads previews by 2rem on each side.
  height: 'calc(100vh - 4rem)',
});

/** Stand-ins for a page's blocks, tall enough together to scroll. */
const block = styleVariants({
  bar: { height: '2rem' },
  short: { height: '8rem' },
  tall: { height: '24rem' },
  rail: { height: '32rem' },
});

export const pagePreviewStyles = { frame, block };
