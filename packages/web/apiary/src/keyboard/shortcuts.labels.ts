export type ShortcutsLabels = {
  runOperation: string;
  openOperation: string;
  findField: string;
  toggleFieldTypes: string;
  toggleInsertionMode: string;
  prettify: string;
  /** Section headings for the shortcuts. */
  documentGroup: string;
  editorGroup: string;
  schemaTreeGroup: string;
  /** Key names as drawn off Apple platforms, where keys show words rather than glyphs. */
  ctrlKey: string;
  shiftKey: string;
  enterKey: string;
  escapeKey: string;
  /** Key names as a screen reader says them. */
  commandSpoken: string;
  controlSpoken: string;
  shiftSpoken: string;
};

export const defaultShortcutsLabels: ShortcutsLabels = {
  runOperation: 'Run the operation',
  openOperation: 'Open an operation',
  findField: 'Find a field',
  toggleFieldTypes: 'Toggle return types',
  toggleInsertionMode: 'Toggle __typename insertion',
  prettify: 'Prettify',
  documentGroup: 'Document',
  editorGroup: 'Editor',
  schemaTreeGroup: 'Schema tree',
  ctrlKey: 'Ctrl',
  shiftKey: 'Shift',
  enterKey: 'Enter',
  escapeKey: 'Esc',
  commandSpoken: 'Command',
  controlSpoken: 'Control',
  shiftSpoken: 'Shift',
};
