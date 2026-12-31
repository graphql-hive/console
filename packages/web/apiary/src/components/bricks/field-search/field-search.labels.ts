export type FieldSearchLabels = {
  /** The button, the popover and its search field. */
  find: string;
  clear: string;
  /** Before anything is typed. */
  prompt: string;
  noMatch: string;
  picked: (line: number) => string;
  add: string;
  goTo: string;
  pickedHeading: string;
  addableHeading: string;
  elsewhereHeading: string;
  /** Under the results: what Enter does. */
  hint: string;
};

export const defaultFieldSearchLabels: FieldSearchLabels = {
  find: 'Find a field',
  clear: 'Clear',
  prompt: 'Type the name of a field.',
  noMatch: 'No field of the schema matches.',
  picked: line => `picked, line ${line}`,
  add: 'Add',
  goTo: 'Go to',
  pickedHeading: 'In this operation',
  addableHeading: 'Can be added here',
  elsewhereHeading: 'Elsewhere in the schema',
  hint: 'Enter adds the field at its place in the operation.',
};
