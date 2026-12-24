export type VariablesEditorLabels = {
  /** Under the editor when the variables do not parse. */
  invalid: string;
  /** Names the editor for assistive technology. */
  editorLabel: string;
};

export const defaultVariablesEditorLabels: VariablesEditorLabels = {
  invalid: 'Variables are not valid JSON5',
  editorLabel: 'Variables',
};
