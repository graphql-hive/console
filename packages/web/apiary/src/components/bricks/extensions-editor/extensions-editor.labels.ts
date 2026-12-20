export type ExtensionsEditorLabels = {
  /** Over the editor, and its name for assistive technology. */
  title: string;
  /** Under the editor when the extensions do not parse. */
  invalid: string;
};

export const defaultExtensionsEditorLabels: ExtensionsEditorLabels = {
  title: 'Extensions',
  invalid: 'Extensions are not valid JSON5',
};
