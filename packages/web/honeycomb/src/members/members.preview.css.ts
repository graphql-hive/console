import { style } from '@vanilla-extract/css';

export const membersPreviewStyles = {
  states: style({ display: 'flex', flexWrap: 'wrap', alignItems: 'flex-start', gap: '2rem' }),

  // The width Figma draws the block at, with the panel's padding around it.
  width: style({ width: '19.6875rem' }),
};
