import { style, typography, vars } from '../../../theme';

export const documentsListStyles = {
  list: style(
    {
      display: 'flex',
      flexDirection: 'column',
      gap: '1px',
      minWidth: 0,
      padding: vars.space[1.5],
    },
    'documents-list',
  ),

  head: style(
    {
      display: 'flex',
      alignItems: 'center',
      gap: vars.space[2],
      minHeight: '1.75rem',
      paddingInlineStart: vars.space[2],
    },
    'documents-list-head',
  ),

  title: style({ ...typography.label, color: vars.text.secondary }, 'documents-list-title'),

  count: style({ ...typography.help, flex: 1, color: vars.text.tertiary }, 'documents-list-count'),

  renaming: style(
    { display: 'flex', alignItems: 'center', minHeight: '1.75rem' },
    'documents-list-renaming',
  ),

  dot: style(
    {
      display: 'block',
      width: '0.4375rem',
      height: '0.4375rem',
      borderRadius: vars.radius.full,
      background: vars.accent.line,
    },
    'documents-list-dot',
  ),
};
