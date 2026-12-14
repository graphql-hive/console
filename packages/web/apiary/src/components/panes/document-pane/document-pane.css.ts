import { style, typography, vars } from '../../../theme';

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
      flexWrap: 'wrap',
      gap: vars.space[1.5],
      minHeight: '2.8125rem',
      padding: `${vars.space[2]} ${vars.space[2.5]}`,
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
      gap: vars.space[3],
      padding: `${vars.space[2]} ${vars.space[3.5]}`,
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

  skeleton: style(
    {
      gap: '1.125rem',
      padding: `${vars.space[3.5]} ${vars.space[3.5]} ${vars.space[3.5]} 3rem`,
    },
    'document-pane-skeleton',
  ),
};
