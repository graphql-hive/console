export type EditorLabels = {
  /** At the end of an argument's row in the Inline fields view. */
  argument: string;
  /** Names an argument's row in the Inline fields view for assistive technology. */
  argumentRow: (name: string) => string;
};

export const defaultEditorLabels: EditorLabels = {
  argument: 'argument',
  argumentRow: name => `${name} argument`,
};
