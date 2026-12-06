import { style } from '@vanilla-extract/css';

export const userMenuPreviewStyles = {
  // Room on both sides: the menu opens toward the start, its submenus toward the end.
  stage: style({ display: 'flex', paddingInlineStart: '18rem' }),
};
