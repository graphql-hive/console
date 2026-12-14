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

  note: style(
    {
      ...typography.bodyDense,
      flex: 'none',
      padding: `${vars.space[2.5]} ${vars.space[3.5]}`,
      borderBottom: `1px solid ${vars.border.subtle}`,
      color: vars.text.secondary,
    },
    'document-pane-note',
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

  editor: style({ flex: 1, minHeight: 0 }, 'document-pane-editor'),

  preview: style(
    { ...typography.codeSmall, display: 'flex', flexDirection: 'column', gap: vars.space[0.5] },
    'document-pane-preview',
  ),

  previewRow: style(
    { display: 'flex', justifyContent: 'space-between', gap: vars.space[4] },
    'document-pane-preview-row',
  ),

  previewValue: style(
    {
      maxWidth: '14rem',
      overflow: 'hidden',
      textOverflow: 'ellipsis',
      whiteSpace: 'nowrap',
    },
    'document-pane-preview-value',
  ),

  saveForm: style(
    {
      display: 'flex',
      flexDirection: 'column',
      gap: vars.space[3],
      width: '18rem',
      padding: `${vars.space[2]} ${vars.space[1.5]}`,
    },
    'document-pane-save-form',
  ),

  saveField: style(
    { display: 'flex', flexDirection: 'column', alignItems: 'stretch', gap: vars.space[1.5] },
    'document-pane-save-field',
  ),

  saveLabel: style({ ...typography.label, color: vars.text.secondary }, 'document-pane-save-label'),

  saveNote: style(
    { ...typography.bodyDense, color: vars.text.secondary },
    'document-pane-save-note',
  ),

  saveActions: style(
    { display: 'flex', justifyContent: 'flex-end', gap: vars.space[1.5] },
    'document-pane-save-actions',
  ),

  message: style(
    {
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'flex-start',
      gap: vars.space[1.5],
      padding: `${vars.space[5]} ${vars.space[3.5]} ${vars.space[3.5]}`,
    },
    'document-pane-message',
  ),

  messageTitle: style(
    { ...typography.bodyStrong, color: vars.text.primary },
    'document-pane-message-title',
  ),

  messageBody: style(
    { ...typography.bodyDense, maxWidth: '30rem', color: vars.text.secondary },
    'document-pane-message-body',
  ),

  skeleton: style(
    {
      gap: '1.125rem',
      padding: `${vars.space[3.5]} ${vars.space[3.5]} ${vars.space[3.5]} 3rem`,
    },
    'document-pane-skeleton',
  ),

  panel: style({ ...panelBase, width: 'min(28.75rem, 90vw)' }, 'document-pane-panel'),

  widePanel: style({ ...panelBase, width: 'min(38.75rem, 90vw)' }, 'document-pane-wide-panel'),
};
