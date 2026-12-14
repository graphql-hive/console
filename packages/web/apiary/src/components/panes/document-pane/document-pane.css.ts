import { style, typography, vars } from '../../../theme';

const panelBase = {
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[1.5],
  padding: `${vars.space[1]} ${vars.space[1]} ${vars.space[1.5]}`,
} as const;

const bar = {
  height: '0.5rem',
  maxWidth: '100%',
  borderRadius: vars.radius.xs,
  background: vars.bg.track,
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

  operationTypeLabel: style(
    { ...typography.bodyDense, color: vars.text.secondary },
    'document-pane-operation-type-label',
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
    { display: 'flex', flexDirection: 'column', gap: vars.space[3], width: '18rem' },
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

  // Three groups of three lines, each a step further in, on the editor's rows.
  skeleton: style(
    {
      display: 'flex',
      flexDirection: 'column',
      gap: '1.125rem',
      padding: `${vars.space[3.5]} ${vars.space[3.5]} ${vars.space[3.5]} 3rem`,
    },
    'document-pane-skeleton',
  ),

  skeletonBar: {
    1: style({ ...bar, width: '7.5rem' }),
    2: style({ ...bar, width: '10.8125rem', marginInlineStart: '1.125rem' }),
    3: style({ ...bar, width: '14.125rem', marginInlineStart: '2.25rem' }),
    4: style({ ...bar, width: '17.4375rem' }),
    5: style({ ...bar, width: '10.75rem', marginInlineStart: '1.125rem' }),
    6: style({ ...bar, width: '14.0625rem', marginInlineStart: '2.25rem' }),
    7: style({ ...bar, width: '17.375rem' }),
    8: style({ ...bar, width: '10.6875rem', marginInlineStart: '1.125rem' }),
    9: style({ ...bar, width: '14rem', marginInlineStart: '2.25rem' }),
  },

  panel: style({ ...panelBase, width: 'min(28.75rem, 90vw)' }, 'document-pane-panel'),

  widePanel: style({ ...panelBase, width: 'min(38.75rem, 90vw)' }, 'document-pane-wide-panel'),
};
