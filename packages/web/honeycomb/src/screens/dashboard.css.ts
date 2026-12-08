import { style } from '@vanilla-extract/css';

export const orgDashboardStyles = {
  // Fills the block's cell, so a panel that opens beside it lines up with the block.
  block: style({ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', minWidth: 0 }),
};
