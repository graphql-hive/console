import { style, styleVariants } from '@vanilla-extract/css';

export const projectListPreviewStyles = {
  sizes: style({ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: '3rem' }),

  // The widths Figma draws each size at.
  width: styleVariants({
    full: { width: '100%' },
    m: { width: '39.375rem' },
    s: { width: '18.6875rem' },
  }),
};
