import { style, typography, vars } from '../../../theme';

export const extensionsEditorStyles = {
  container: style({ display: 'flex', flexDirection: 'column', minWidth: 0 }),

  head: style({
    display: 'flex',
    alignItems: 'center',
    gap: vars.space[3],
    padding: `${vars.space[0.5]} ${vars.space[2]} ${vars.space[1.5]}`,
  }),

  title: style({ ...typography.label, color: vars.text.secondary }),

  rule: style({ flex: '1 1 0', height: 1, background: vars.border.subtle }),
};
