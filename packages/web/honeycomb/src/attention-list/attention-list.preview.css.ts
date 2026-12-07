import { style } from '@vanilla-extract/css';

export const attentionListPreviewStyles = {
  states: style({
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'flex-start',
    gap: '2rem',
  }),

  // The width Figma draws the block at, with the panel's padding around it.
  width: style({ width: '40.375rem' }),
  narrow: style({ width: '19.6875rem' }),
};
