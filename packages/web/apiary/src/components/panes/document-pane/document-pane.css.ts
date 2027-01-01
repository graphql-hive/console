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

  foot: style(
    { display: 'flex', flex: 'none', marginBlockStart: 'auto', padding: vars.space[3] },
    'document-pane-foot',
  ),

  // What the documents chip opens: the open documents, and in Inline fields the library under them.
  documents: style(
    { width: '20rem', maxHeight: '28rem', overflowY: 'auto' },
    'document-pane-documents',
  ),

  saveForm: style(
    {
      width: '18rem',
      padding: `${vars.space[2]} ${vars.space[1.5]}`,
    },
    'document-pane-save-form',
  ),

  saveNote: style(
    { ...typography.bodyDense, color: vars.text.secondary },
    'document-pane-save-note',
  ),
};
