import { style, styleVariants } from '@vanilla-extract/css';

export const versionListPreviewStyles = {
  sizes: style({ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: '2rem' }),

  // The widths Figma draws each size at, with the panel's padding around them.
  width: styleVariants({
    m: { width: '40.375rem' },
    s: { width: '19.6875rem' },
  }),
};
