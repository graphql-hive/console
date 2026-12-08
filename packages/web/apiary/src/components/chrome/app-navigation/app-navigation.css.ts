import { recipe, vars } from '../../../theme';

export const appNavigationStyles = {
  container: recipe({
    base: {
      display: 'flex',
      alignItems: 'center',
      fontSize: vars.type.body.size,
    },

    variants: {
      orientation: {
        horizontal: {
          flexDirection: 'row',
          gap: vars.space[2],
          height: '2rem',
        },
        vertical: {
          flexDirection: 'column',
          gap: vars.space[1],
          width: '2.5rem',
        },
      },
    },
  }),

  list: recipe({
    base: {
      display: 'flex',
    },

    variants: {
      orientation: {
        horizontal: {
          flexDirection: 'row',
          gap: vars.space[6],
        },
        vertical: {
          flexDirection: 'column',
          gap: vars.space[3],
          marginTop: vars.space[3],
        },
      },
    },
  }),
};
