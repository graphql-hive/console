export type PreflightPromptLabels = {
  /** Stands in for the script's title when it gives none. */
  untitled: string;
  /** The dialog title, given the script's title or `untitled`. */
  title: (title: string) => string;
  /** Under the title when the script gives no description. */
  description: string;
  cancel: string;
  continue: string;
};

export const defaultPreflightPromptLabels: PreflightPromptLabels = {
  untitled: 'a value',
  title: title => `The preflight script asks for ${title}`,
  description: 'It needs a value before the operation runs.',
  cancel: 'Cancel',
  continue: 'Continue',
};
