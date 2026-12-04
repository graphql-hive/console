import { style } from '@vanilla-extract/css';

// The canvas centers a preview. The panel is 880px wide, so the trigger sits at the start.
export const stage = style({ width: '100%', minHeight: '34rem', alignContent: 'start' });
