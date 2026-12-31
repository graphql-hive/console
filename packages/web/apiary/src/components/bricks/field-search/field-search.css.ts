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

  // The listbox and its groups stack their rows as the results do.
  list: style({ display: 'flex', flexDirection: 'column', gap: 1 }, 'field-search-list'),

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
