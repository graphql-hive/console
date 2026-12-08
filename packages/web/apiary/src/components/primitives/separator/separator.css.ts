import { recipe, vars } from '../../../theme';

export const separatorClass = recipe({
  base: {
    display: 'block',
    backgroundColor: vars.border.default,
  },

  variants: {
    orientation: {
      horizontal: {
        height: '0.0625rem',
        width: '100%',
      },
      vertical: {
        width: '0.0625rem',
        height: '100%',
      },
    },
  },
});
