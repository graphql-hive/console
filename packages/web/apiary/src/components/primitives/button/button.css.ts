import { globalStyle, recipe, typography, vars } from '../../../theme';

export const buttonClass = recipe({
  base: [
    {
      height: '1.5rem',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      gap: vars.space[1],
      paddingLeft: vars.space[2],
      paddingRight: vars.space[2],

      ...typography.label,
      color: vars.text.secondary,
      backgroundColor: vars.bg.surface,

      border: `1px solid ${vars.border.default}`,
      borderRadius: vars.radius.md,
      transition: `all .15s ${vars.motion.ease.authentic}`,

      ':hover': {
        backgroundColor: vars.bg.hover,
        border: `1px solid ${vars.border.strong}`,
        color: vars.text.primary,
      },
    },
  ],

  variants: {
    // Text only, for a quiet action beside other text.
    ghost: {
      true: {
        paddingLeft: 0,
        paddingRight: 0,
        color: vars.text.primary,
        backgroundColor: 'transparent',
        border: '1px solid transparent',

        ':hover': {
          backgroundColor: 'transparent',
          border: '1px solid transparent',
          textDecoration: 'underline',
        },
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

  compoundVariants: [
    {
      variants: { ghost: true, state: 'disabled' },
      style: {
        ':hover': { textDecoration: 'none' },
      },
    },
  ],
});

globalStyle(`${buttonClass()}:hover svg path`, {
  fill: vars.text.primary,
});
