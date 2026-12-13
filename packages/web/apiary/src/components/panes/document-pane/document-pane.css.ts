import { style, vars } from '../../../theme';

export const documentPaneStyles = {
  container: style(
    {
      display: 'flex',
      flexDirection: 'column',
      height: '100%',
      minWidth: 0,
      background: vars.bg.surface,
    },
    'document-pane',
  ),

  controls: style(
    {
      display: 'flex',
      flexWrap: 'wrap',
      alignItems: 'center',
      gap: vars.space[1.5],
      flex: 'none',
      minHeight: '2.8125rem',
      padding: `${vars.space[2]} ${vars.space[2.5]}`,
      borderBottom: `1px solid ${vars.border.subtle}`,
    },
    'document-pane-controls',
  ),

  // Controls keep their own width. When the row is too narrow for them all, it wraps.
  fixed: style({ display: 'flex', flex: 'none' }, 'document-pane-fixed'),

  actions: style(
    {
      display: 'flex',
      flex: 'none',
      alignItems: 'center',
      gap: vars.space[1.5],
      marginInlineStart: 'auto',
    },
    'document-pane-actions',
  ),

  editor: style({ flex: 1, minHeight: 0 }, 'document-pane-editor'),

  panel: style(
    {
      display: 'flex',
      flexDirection: 'column',
      gap: vars.space[1.5],
      width: 'min(28.75rem, 90vw)',
      padding: `${vars.space[1]} ${vars.space[1]} ${vars.space[1.5]}`,
    },
    'document-pane-panel',
  ),
};
