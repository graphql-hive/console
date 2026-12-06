import { style } from '@vanilla-extract/css';

const frame = style({
  display: 'flex',
  flexDirection: 'column',
  width: '100%',
  minHeight: '24rem',
});

export const headerPreviewStyles = { frame };
