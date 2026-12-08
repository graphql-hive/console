import { style, typography, vars } from '../../../../theme';

export const headersEditorStyles = {
  container: style({
    display: 'flex',
    flexDirection: 'column',
    gap: vars.space[2],
    minWidth: 320,
  }),

  header: style({
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: vars.space[2],
  }),

  title: style({
    ...typography.label,
    color: vars.text.secondary,
  }),

  rows: style({
    display: 'flex',
    flexDirection: 'column',
    gap: vars.space[1.5],
  }),

  row: style({
    display: 'flex',
    alignItems: 'center',
    gap: vars.space[1.5],
  }),

  field: style({ flex: 1, minWidth: 0 }),

  error: style({
    fontSize: vars.type.help.size,
    color: vars.status.danger,
  }),

  addButton: style({ alignSelf: 'flex-start' }),
};
