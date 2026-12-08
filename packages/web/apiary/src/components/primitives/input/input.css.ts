import { globalStyle, recipe, style, vars } from '../../../theme';

export const inputStyles = {
  container: recipe(
    {
      base: {
        position: 'relative',
        display: 'flex',
        alignItems: 'center',
        height: '2.5rem',
        width: '100%',
        backgroundColor: vars.bg.inset,
      },

      variants: {
        withClearValue: {
          false: {},
          true: {
            paddingRight: vars.space[6],
          },
        },
        withLeftIcon: {
          false: {},
          true: {
            paddingLeft: vars.space[4],
          },
        },
      },
    },
    'input-container',
  ),

  input: style(
    {
      border: '1px solid transparent',
      height: '100%',
      width: '100%',
      paddingLeft: vars.space[2],
      backgroundColor: vars.bg.inset,
      color: vars.text.secondary,

      selectors: {
        '&::placeholder': {
          color: vars.text.tertiary,
        },
        '&:focus': {
          outline: 'none',
          color: vars.text.primary,
        },
        '&:focus&::placeholder': {
          color: vars.text.disabled,
        },
      },
    },
    'input-element',
  ),

  iconContainer: recipe(
    {
      base: {
        position: 'absolute',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      },

      variants: {
        location: {
          left: {
            left: vars.space[2],
          },
          right: {
            right: vars.space[2],
          },
        },
      },
    },
    'input-icon-container',
  ),
};

// below we're styling the left icon when focused within the container
globalStyle(`${inputStyles.container()}:focus-within [data-location="left"] svg path`, {
  fill: vars.text.primary,
});

globalStyle(`${inputStyles.container()}:focus-within [data-location="left"] svg`, {
  transform: 'scale(1.3)',
});
