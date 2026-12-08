import { recipe, style, typography, vars } from '../../../theme';

export const sdlFrameStyles = {
  root: recipe(
    {
      base: {
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        width: '100%',
        minWidth: 0,
        backgroundColor: vars.bg.surface,
      },
      variants: {
        frame: {
          none: {},
          bordered: {
            border: `1px solid ${vars.border.subtle}`,
            borderRadius: vars.radius.md,
            overflow: 'hidden',
          },
        },
      },
      defaultVariants: { frame: 'none' },
    },
    'sdl-frame',
  ),

  body: style({
    position: 'relative',
    flex: 1,
    minHeight: 0,
  }),

  // Contains CodeMirror's z-indexed panels, so the overlays can cover them.
  editor: style({
    height: '100%',
    isolation: 'isolate',
  }),

  // Loading and empty states sit over the editor, which stays mounted.
  overlay: style({
    position: 'absolute',
    inset: 0,
    display: 'flex',
    flexDirection: 'column',
    backgroundColor: vars.bg.surface,
  }),

  empty: style({
    flex: 1,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: vars.space[10],
    ...typography.bodyDense,
    color: vars.text.secondary,
    textAlign: 'center',
  }),
};
