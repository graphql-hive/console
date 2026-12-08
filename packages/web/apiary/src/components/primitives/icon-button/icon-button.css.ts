import { globalStyle, recipe, vars } from '../../../theme';
import { iconClass } from '../icon/icon.css';

export const iconButtonClass = recipe({
  base: [
    {
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      flexShrink: 0,
      borderRadius: vars.radius.md,
      border: `1px solid transparent`,
      transform: 'rotate(0deg)',
      transition: `all .15s ${vars.motion.ease.authentic}`,
    },
  ],

  variants: {
    ghost: {
      false: {
        border: `1px solid ${vars.border.default}`,
        backgroundColor: vars.bg.surface,

        ':hover': {
          border: `1px solid ${vars.border.strong}`,
          backgroundColor: vars.bg.hover,
        },
      },
      true: {
        ':hover': {
          backgroundColor: vars.fill.neutral,
        },
      },
    },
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
      mini: {
        height: '1.5rem',
        width: '1.5rem',
      },
      small: {
        height: '2rem',
        width: '2rem',
      },
      medium: {
        height: '2.5rem',
        width: '2.5rem',
      },
      large: {
        height: '2.5rem',
        width: '2.5rem',
      },
    },
    state: {
      active: {},
      highlight: {},
      disabled: {
        ':hover': { backgroundColor: 'transparent' },
      },
    },
  },
});

globalStyle(`${iconButtonClass()}:hover svg path`, {
  fill: vars.text.primary,
});

// hover over icon-button scales the underlying icon
// transition is in iconClass.css.ts
globalStyle(`${iconButtonClass()}:hover ${iconClass()}`, {
  transform: `scale(1.1)`,
});

globalStyle(`${iconButtonClass.classNames.variants.state.disabled}:hover ${iconClass()}`, {
  transform: `none`,
});

globalStyle(`${iconButtonClass.classNames.variants.state.highlight} svg path`, {
  fill: vars.accent.line,
});

globalStyle(`${iconButtonClass.classNames.variants.state.active} svg path`, {
  fill: vars.text.primary,
});

globalStyle(`${iconButtonClass.classNames.variants.state.disabled} svg path`, {
  fill: vars.text.secondary,
});

globalStyle(`${iconButtonClass.classNames.variants.state.disabled}:hover svg path`, {
  fill: vars.text.secondary,
});
