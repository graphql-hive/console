import { recipe, style, typography, vars } from '../../theme';

export const docsEditorStyles = {
  container: recipe({
    base: {
      display: 'flex',
      minHeight: 0,
      gap: vars.space[2],
      border: `1px solid ${vars.border.subtle}`,
      borderRadius: vars.radius.md,
      padding: vars.space[2],
      backgroundColor: vars.bg.surface,
    },
    variants: {
      orientation: {
        vertical: { flexDirection: 'column' },
        horizontal: { flexDirection: 'row' },
      },
    },
    defaultVariants: { orientation: 'vertical' },
  }),

  toolbar: style({
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'flex-end',
  }),

  // A fixed split rather than a Resizer: a docs column has no room for a drag
  // handle and the height is set by the host.
  pane: style({
    display: 'flex',
    flexDirection: 'column',
    flex: 1,
    minHeight: 0,
    minWidth: 0,
    gap: vars.space[1],
  }),

  paneLabel: style({
    ...typography.overline,
    color: vars.text.tertiary,
  }),

  editor: style({
    flex: 1,
    minHeight: 0,
  }),
};
