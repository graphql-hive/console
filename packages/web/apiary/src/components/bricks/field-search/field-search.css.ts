import { style, typography, vars } from '../../../theme';

export const fieldSearchStyles = {
  panel: style(
    {
      display: 'flex',
      flexDirection: 'column',
      gap: vars.space[1],
      width: 'min(26.5rem, 90vw)',
    },
    'field-search-panel',
  ),

  results: style(
    { display: 'flex', flexDirection: 'column', gap: 1, maxHeight: '20rem', overflowY: 'auto' },
    'field-search-results',
  ),

  row: style(
    {
      display: 'flex',
      alignItems: 'center',
      gap: vars.space[2],
      minHeight: '1.75rem',
      padding: `${vars.space[1.5]} ${vars.space[2]}`,
      border: 'none',
      borderRadius: vars.radius.sm,
      background: 'transparent',
      textAlign: 'start',
      cursor: 'pointer',
    },
    'field-search-row',
  ),

  rowActive: style({ background: vars.bg.selected }, 'field-search-row-active'),

  name: style(
    { ...typography.codeSmall, flex: 'none', color: vars.text.primary },
    'field-search-name',
  ),

  where: style(
    {
      ...typography.help,
      flex: '1 1 0',
      minWidth: 0,
      overflow: 'hidden',
      textOverflow: 'ellipsis',
      whiteSpace: 'nowrap',
      color: vars.text.tertiary,
    },
    'field-search-where',
  ),

  action: style(
    { ...typography.help, flex: 'none', color: vars.text.tertiary },
    'field-search-action',
  ),

  foot: style(
    {
      ...typography.help,
      padding: `${vars.space[2]} ${vars.space[2]} ${vars.space[0.5]}`,
      color: vars.text.tertiary,
    },
    'field-search-foot',
  ),

  message: style(
    { ...typography.help, padding: vars.space[2], color: vars.text.secondary },
    'field-search-message',
  ),
};
