import { globalStyle, recipe, vars } from '../../../theme';

export const iconClass = recipe({
  base: {
    display: 'flex',
    transform: 'rotate(0deg)',
    transition: `all .15s ${vars.motion.ease.authentic}`,
  },

  variants: {
    rotate: {
      '90': {
        transform: 'rotate(90deg)',
      },
      '180': {
        transform: 'rotate(180deg)',
      },
      '270': {
        transform: 'rotate(270deg)',
      },
    },
    size: {
      small: {
        height: '0.75rem',
        width: '0.75rem',
      },
      medium: {
        height: '1rem',
        width: '1rem',
      },
      large: {
        height: '1.25rem',
        width: '1.25rem',
      },
    },
  },
});

globalStyle(`${iconClass()} svg path`, {
  fill: vars.text.secondary,
  transition: `all .15s ${vars.motion.ease.authentic}`,
});
