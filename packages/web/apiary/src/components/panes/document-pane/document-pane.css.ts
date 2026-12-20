import { truncate } from '@graphql-hive/honeycomb-primitives/styles/truncate';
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
      ...truncate,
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

  saveNote: style(
    { ...typography.bodyDense, color: vars.text.secondary },
    'document-pane-save-note',
  ),

  // The same ask as closing a tab with unsaved changes (S46, S48).
  confirm: style(
    {
      display: 'flex',
      flexDirection: 'column',
      gap: vars.space[1],
      width: 'min(19rem, var(--available-width))',
      padding: vars.space[1.5],
    },
    'document-pane-confirm',
  ),

  confirmTitle: style(
    { ...typography.bodyDense, color: vars.text.primary },
    'document-pane-confirm-title',
  ),

  confirmBody: style(
    { ...typography.help, color: vars.text.secondary },
    'document-pane-confirm-body',
  ),

  confirmActions: style(
    {
      display: 'flex',
      justifyContent: 'flex-end',
      gap: vars.space[2],
      marginBlockStart: vars.space[2.5],
    },
    'document-pane-confirm-actions',
  ),
};
