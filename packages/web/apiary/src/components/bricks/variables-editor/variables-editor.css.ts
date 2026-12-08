import { style, typography, vars } from '../../../theme';

export const variablesEditorStyles = {
  container: style({
    display: 'flex',
    flexDirection: 'column',
    gap: vars.space[1],
    minHeight: 0,
  }),

  label: style({
    ...typography.overline,
    color: vars.text.tertiary,
  }),

  error: style({
    color: vars.status.danger,
    fontSize: vars.type.help.size,
  }),
};
