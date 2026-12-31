import { style } from '@vanilla-extract/css';

export const pinButtonPreviewStyles = {
  // The popup hangs from the button's end, as it does at the top right of a page.
  stage: style({
    width: '100%',
    minHeight: '22rem',
    justifyItems: 'end',
    alignContent: 'start',
  }),
};
