import { style } from '@vanilla-extract/css';

export const tablePreviewStyles = {
  // Figma's Table is 972px wide.
  frame: style({ width: '60.75rem', maxWidth: '100%' }),
  narrow: style({ width: '35rem', maxWidth: '100%' }),
};
