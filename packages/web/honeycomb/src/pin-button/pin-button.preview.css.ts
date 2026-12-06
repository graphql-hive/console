import { style } from '@vanilla-extract/css';

// The popup hangs from the button's end, as it does at the top right of a page.
const stage = style({
  width: '100%',
  minHeight: '22rem',
  justifyItems: 'end',
  alignContent: 'start',
});

export const pinButtonPreviewStyles = { stage };
