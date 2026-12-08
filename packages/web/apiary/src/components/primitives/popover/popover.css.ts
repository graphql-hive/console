import { keyframes, style, themeContract } from '../../../theme';

const slideUpAndFade = keyframes({
  from: {
    opacity: 0,
    transform: 'translateY(2px)',
  },
  to: {
    opacity: 1,
    transform: 'translateY(0)',
  },
});

const slideRightAndFade = keyframes({
  from: {
    opacity: 0,
    transform: 'translateX(-2px)',
  },
  to: {
    opacity: 1,
    transform: 'translateX(0)',
  },
});

const slideDownAndFade = keyframes({
  from: {
    opacity: 0,
    transform: 'translateY(-2px)',
  },
  to: {
    opacity: 1,
    transform: 'translateY(0)',
  },
});

const slideLeftAndFade = keyframes({
  from: {
    opacity: 0,
    transform: 'translateX(2px)',
  },
  to: {
    opacity: 1,
    transform: 'translateX(0)',
  },
});

export const popoverStyles = {
  content: style({
    position: 'relative',
    zIndex: 2,
    width: 260,
    padding: themeContract.px[20],
    backgroundColor: themeContract.bg.raised,
    borderRadius: themeContract.radii.lg,
    boxShadow: themeContract.shadows.popover,
    animationDuration: '400ms',
    animationTimingFunction: 'cubic-bezier(0.16, 1, 0.3, 1)',
    willChange: 'transform, opacity',

    selectors: {
      '&:focus': {
        // boxShadow: themeContract.shadows.boxFocus,
      },

      '&[data-open][data-side="top"]': {
        animationName: slideDownAndFade,
      },

      '&[data-open][data-side="right"]': {
        animationName: slideLeftAndFade,
      },

      '&[data-open][data-side="bottom"]': {
        animationName: slideUpAndFade,
      },

      '&[data-open][data-side="left"]': {
        animationName: slideRightAndFade,
      },
    },
  }),

  arrow: style({
    fill: themeContract.bg.raised,
  }),

  close: style({
    position: 'absolute',
    top: themeContract.px[8],
    right: themeContract.px[8],
  }),
};
