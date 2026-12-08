import { keyframes, style, vars } from '../../../theme';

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

export const tooltipStyles = {
  content: style({
    userSelect: 'none',
    paddingTop: vars.space[1.5],
    paddingBottom: vars.space[1.5],
    paddingLeft: vars.space[2],
    paddingRight: vars.space[2],
    fontSize: vars.type.label.size,
    color: vars.on.inverse,
    backgroundColor: vars.fill.inverse,
    borderRadius: vars.radius.sm,
    boxShadow: vars.shadow.lift,
    animationDuration: '400ms',
    animationTimingFunction: vars.motion.ease.authentic,
    willChange: 'transform, opacity',

    selectors: {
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
    fill: vars.fill.inverse,
  }),
};
