import { globalStyle, recipe, themeContract } from '../../../theme';

export const appNavigationItemClass = recipe({
  base: {
    display: 'flex',
    alignItems: 'center',
    fontSize: themeContract.px[14],
    cursor: 'pointer',
    transition: `all .15s ${themeContract.motion.authentic}`,

    ':hover': {
      color: themeContract.text.primary,
    },
  },

  variants: {
    active: {
      false: {
        color: themeContract.text.secondary,
        fontWeight: 500,
      },
      true: {
        color: themeContract.text.primary,
        fontWeight: 600,
      },
    },
    orientation: {
      horizontal: {
        height: themeContract.px[32],
        flexDirection: 'row',
        gap: 4,
      },
      vertical: {
        flexDirection: 'column',
        width: themeContract.px[40],
        height: themeContract.px[40],
        overflow: 'hidden',
      },
    },
  },
});

globalStyle(`${appNavigationItemClass.classNames.variants.active.true} svg path`, {
  fill: themeContract.text.primary,
});

globalStyle(`${appNavigationItemClass()}:hover svg path`, {
  fill: themeContract.text.primary,
});
