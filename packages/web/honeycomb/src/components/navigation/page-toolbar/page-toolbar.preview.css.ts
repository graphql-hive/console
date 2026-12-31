import { style } from '@vanilla-extract/css';

export const pageToolbarPreviewStyles = {
  // The toolbar sits at the end, as it does on a page, so its popups have room to open.
  stage: style({
    width: '100%',
    minHeight: '22rem',
    justifyItems: 'end',
    alignContent: 'start',
  }),
};
