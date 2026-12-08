import { recipe, style, vars } from '../../../theme';

export const kbdStyles = {
  root: style(
    {
      display: 'inline-flex',
      alignItems: 'center',
      gap: vars.space[0.5],
    },
    'kbd-root',
  ),

  key: recipe(
    {
      base: {
        display: 'grid',
        placeItems: 'center',
        minWidth: '1rem',
        height: '1rem',
        paddingLeft: vars.space[1],
        paddingRight: vars.space[1],
        borderRadius: vars.radius.xs,
        // The global reset already gives kbd the mono family; size and leading
        // are set here so a chip keeps its box whatever text sits beside it.
        fontSize: vars.type.kbd.size,
        lineHeight: 1,
      },

      variants: {
        tone: {
          default: {
            color: vars.text.secondary,
            backgroundColor: vars.fill.neutral,
            border: `1px solid ${vars.border.default}`,
          },
          // For the tooltip popup's inverse surface. A default chip would
          // disappear into it.
          inverted: {
            color: vars.on.inverse,
            backgroundColor: 'transparent',
            border: `1px solid color-mix(in srgb, ${vars.on.inverse} 40%, transparent)`,
          },
        },
      },
    },
    'kbd-key',
  ),

  // Standard visually-hidden block. Worth hoisting into the style package the
  // moment anything else needs it.
  spoken: style(
    {
      position: 'absolute',
      width: 1,
      height: 1,
      padding: 0,
      margin: -1,
      overflow: 'hidden',
      clipPath: 'inset(50%)',
      whiteSpace: 'nowrap',
      border: 0,
    },
    'kbd-spoken',
  ),
};
