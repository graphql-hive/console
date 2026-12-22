export type EditorLabels = {
  /** At the end of an argument's row in the Inline fields view. */
  argument: string;
  /** Names an argument's row in the Inline fields view for assistive technology. */
  argumentRow: (name: string) => string;
  /** The buttons in the editor's corner, and the tip after copying. */
  prettify: string;
  copyAll: string;
  copied: string;
};

export const defaultEditorLabels: EditorLabels = {
  argument: 'argument',
  argumentRow: name => `${name} argument`,
  prettify: 'Prettify',
  copyAll: 'Copy all',
  copied: 'Copied',
};
