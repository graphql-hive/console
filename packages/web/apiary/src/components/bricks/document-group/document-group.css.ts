import { style, typography, vars } from '../../../theme';

export const documentGroupStyles = {
  container: style(
    {
      display: 'flex',
      flexDirection: 'column',
      height: '100%',
      minWidth: 0,
      background: vars.bg.surface,
      border: `1px solid ${vars.border.subtle}`,
      borderRadius: vars.radius.md,
      overflow: 'hidden',
    },
    'document-group',
  ),

  picker: style({ width: '20rem', maxHeight: '24rem', overflowY: 'auto' }, 'document-group-picker'),

  pane: style({ flex: '1 1 0', minHeight: 0 }, 'document-group-pane'),

  empty: style(
    {
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'flex-start',
      gap: vars.space[1.5],
      padding: `${vars.space[5]} ${vars.space[3.5]}`,
    },
    'document-group-empty',
  ),

  emptyTitle: style(
    { ...typography.bodyStrong, color: vars.text.primary },
    'document-group-empty-title',
  ),

  emptyBody: style(
    { ...typography.bodyDense, color: vars.text.secondary, marginBottom: vars.space[1.5] },
    'document-group-empty-body',
  ),
};
