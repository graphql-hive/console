import { style, typography, vars } from '../../../theme';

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

  off: style({ opacity: 0.55 }),

  addButton: style({ alignSelf: 'flex-start' }),

  provided: style({
    display: 'flex',
    flexDirection: 'column',
    gap: vars.space[2],
    marginTop: vars.space[4],
  }),

  providedText: style({
    ...typography.code,
    flex: 1,
    minWidth: 0,
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
    color: vars.text.primary,
  }),

  providedOff: style({ color: vars.text.tertiary }),

  replaced: style({ color: vars.text.tertiary, textDecoration: 'line-through' }),
};
