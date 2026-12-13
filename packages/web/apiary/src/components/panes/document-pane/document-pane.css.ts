import { style, typography, vars } from '../../../theme';

const panelBase = {
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[1.5],
  padding: `${vars.space[1]} ${vars.space[1]} ${vars.space[1.5]}`,
} as const;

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

  unusedFields: style(
    {
      ...typography.bodyDense,
      display: 'flex',
      flex: 'none',
      alignItems: 'center',
      gap: vars.space[2],
      color: vars.text.secondary,
      cursor: 'pointer',
    },
    'document-pane-unused-fields',
  ),

  operationType: style(
    {
      display: 'flex',
      flex: 'none',
      alignItems: 'center',
      gap: vars.space[3],
      padding: `${vars.space[2]} ${vars.space[3.5]}`,
      borderBottom: `1px solid ${vars.border.subtle}`,
    },
    'document-pane-operation-type',
  ),

  operationTypeLabel: style(
    { ...typography.bodyDense, color: vars.text.secondary },
    'document-pane-operation-type-label',
  ),

  editor: style({ flex: 1, minHeight: 0 }, 'document-pane-editor'),

  panel: style({ ...panelBase, width: 'min(28.75rem, 90vw)' }, 'document-pane-panel'),

  widePanel: style({ ...panelBase, width: 'min(38.75rem, 90vw)' }, 'document-pane-wide-panel'),
};
