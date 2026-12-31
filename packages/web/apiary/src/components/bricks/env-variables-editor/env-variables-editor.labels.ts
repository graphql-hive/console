export type EnvVariablesEditorLabels = {
  /** The note above the editor, up to the `name=value` sample. */
  noteStart: string;
  /** Between the `name=value` and `{{name}}` samples. */
  noteMiddle: string;
  /** After the `{{name}}` sample. */
  noteEnd: string;
  /** In the empty editor: example lines. */
  placeholder: string;
  /** Names the editor for assistive technology. */
  editorLabel: string;
};

export const defaultEnvVariablesEditorLabels: EnvVariablesEditorLabels = {
  noteStart: 'Kept in this browser. One ',
  noteMiddle: ' per line; use a value as ',
  noteEnd: ' in headers, variables and the endpoint.',
  placeholder: 'token=abc123\nregion=eu-west-1',
  editorLabel: 'Env variables',
};
