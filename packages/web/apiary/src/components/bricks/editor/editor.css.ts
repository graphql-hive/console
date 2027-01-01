import { recipe, style, vars } from '../../../theme';

// The raised box a corner's controls sit in.
const corner = {
  position: 'absolute',
  bottom: vars.space[3],
  zIndex: 1,
  display: 'flex',
  padding: vars.space[0.5],
  borderRadius: vars.radius.md,
  border: `1px solid ${vars.border.subtle}`,
  background: vars.bg.raised,
  boxShadow: vars.shadow.lift,
} as const;

export const editorStyles = {
  // Only with actions: the corner row is placed against it.
  withActions: style({
    position: 'relative',
    height: '100%',
    width: '100%',
  }),
  actions: style({ ...corner, right: vars.space[3] }),
  startActions: style({ ...corner, left: vars.space[3] }),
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
            border: `1px solid ${vars.border.subtle}`,
            borderRadius: vars.radius.md,
            overflow: 'hidden',
          },
        },
      },
      defaultVariants: { frame: 'none' },
    },
    'editor-container',
  ),
};
