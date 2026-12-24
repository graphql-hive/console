export type SdlEditorLabels = {
  /** A problem from parsing, given graphql-js's description of it. */
  syntaxError: (detail: string) => string;
  /** Under an operation or fragment in the SDL. */
  onlyTypeSystem: string;
};

export const defaultSdlEditorLabels: SdlEditorLabels = {
  syntaxError: detail => `Syntax error: ${detail}`,
  onlyTypeSystem: 'Only type system definitions belong in SDL.',
};
