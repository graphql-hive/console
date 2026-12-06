import { style } from '@vanilla-extract/css';

// Room on both sides: the menu opens toward the start, its submenus toward the end.
const stage = style({ display: 'flex', paddingInlineStart: '18rem' });

export const userMenuPreviewStyles = { stage };
