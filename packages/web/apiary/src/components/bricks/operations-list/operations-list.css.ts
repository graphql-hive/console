import { style, typography, vars } from '../../../theme';

export const operationsListStyles = {
  container: style(
    {
      display: 'flex',
      flexDirection: 'column',
      gap: '1px',
      height: '100%',
      minWidth: 0,
      padding: `${vars.space[2]} ${vars.space[1.5]}`,
      overflow: 'auto',
    },
    'operations-list',
  ),

  search: style(
    { flex: 'none', borderBottom: `1px solid ${vars.border.subtle}` },
    'operations-list-search',
  ),

  section: style(
    {
      ...typography.overline,
      padding: `${vars.space[2]} ${vars.space[2]} ${vars.space[1]}`,
      color: vars.text.tertiary,
    },
    'operations-list-section',
  ),

  row: style(
    {
      appearance: 'none',
      display: 'flex',
      alignItems: 'center',
      gap: vars.space[2],
      width: '100%',
      minHeight: '1.75rem',
      margin: 0,
      padding: `${vars.space[1.5]} ${vars.space[2]}`,
      border: 'none',
      borderRadius: vars.radius.sm,
      background: 'none',
      textAlign: 'left',
      cursor: 'pointer',
      selectors: {
        '&:hover': { background: vars.fill.neutral },
        '&:focus-visible': { outline: `2px solid ${vars.focus.ring}`, outlineOffset: -2 },
      },
    },
    'operations-list-row',
  ),

  name: style(
    {
      ...typography.codeSmall,
      minWidth: 0,
      overflow: 'hidden',
      textOverflow: 'ellipsis',
      whiteSpace: 'nowrap',
      color: vars.text.primary,
    },
    'operations-list-name',
  ),

  kind: style(
    { ...typography.help, flex: 'none', color: vars.text.tertiary },
    'operations-list-kind',
  ),

  message: style(
    { ...typography.bodyDense, padding: vars.space[2], color: vars.text.secondary },
    'operations-list-message',
  ),
};
