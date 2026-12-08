import { globalStyle, recipe, vars } from '../../../theme';

export const appNavigationItemClass = recipe({
  base: {
    display: 'flex',
    alignItems: 'center',
    fontSize: vars.type.body.size,
    cursor: 'pointer',
    transition: `all .15s ${vars.motion.ease.authentic}`,

    ':hover': {
      color: vars.text.primary,
    },
  },

  variants: {
    active: {
      false: {
        color: vars.text.secondary,
        fontWeight: 500,
      },
      true: {
        color: vars.text.primary,
        fontWeight: 600,
      },
    },
    orientation: {
      horizontal: {
        height: '2rem',
        flexDirection: 'row',
        gap: 4,
      },
      vertical: {
        flexDirection: 'column',
        width: '2.5rem',
        height: '2.5rem',
        overflow: 'hidden',
      },
    },
  },
});

globalStyle(`${appNavigationItemClass.classNames.variants.active.true} svg path`, {
  fill: vars.text.primary,
});

globalStyle(`${appNavigationItemClass()}:hover svg path`, {
  fill: vars.text.primary,
});
