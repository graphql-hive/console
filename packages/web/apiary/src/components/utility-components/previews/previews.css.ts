import { recipe, style, vars } from '../../../theme';

export const previewsStyles = {
  demoGrid: recipe({
    base: {
      display: 'grid',
      gap: vars.space[3],
      maxWidth: '80%',
      width: '100%',
    },
    variants: {
      gap: {
        12: {
          gap: vars.space[3],
        },
        20: {
          gap: vars.space[5],
        },
        64: {
          gap: vars.space[16],
        },
      },
    },
  }),

  demoGridItem: style({
    display: 'flex',
    flexDirection: 'row',
    alignItems: 'center',
  }),
};
