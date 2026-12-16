export type ShortcutsLabels = {
  runOperation: string;
  findField: string;
  toggleFieldTypes: string;
  toggleInsertionMode: string;
  /** Section headings for the shortcuts. */
  documentGroup: string;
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
  findField: 'Find a field',
  toggleFieldTypes: 'Toggle return types',
  toggleInsertionMode: 'Toggle __typename insertion',
  documentGroup: 'Document',
  schemaTreeGroup: 'Schema tree',
  ctrlKey: 'Ctrl',
  shiftKey: 'Shift',
  enterKey: 'Enter',
  escapeKey: 'Esc',
  commandSpoken: 'Command',
  controlSpoken: 'Control',
  shiftSpoken: 'Shift',
};
