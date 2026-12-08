import { recipe, themeContract } from '../../../theme';

export const editorStyles = {
  container: recipe(
    {
      base: {
        height: '100%',
        width: '100%',
      },
      variants: {
        // An optional visual frame so callers (e.g. the headers editor) get a
        // bordered box from a prop rather than a wrapping element.
        frame: {
          none: {},
          bordered: {
            border: `1px solid ${themeContract.border.subtle}`,
            borderRadius: themeContract.radii.md,
            overflow: 'hidden',
          },
        },
      },
      defaultVariants: { frame: 'none' },
    },
    'editor-container',
  ),
};
