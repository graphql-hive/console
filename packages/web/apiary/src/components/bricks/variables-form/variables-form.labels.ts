import { plural } from '../../../labels/format';

export type VariablesFormLabels = {
  title: string;
  /** The switch between the form and JSON. */
  editAs: string;
  form: string;
  json: string;
  noVariables: string;
  /** In place of the form when the operation does not parse. */
  syntaxError: string;
  /** A value with nothing in it, and the choice that takes a picked value away. */
  notSet: string;
  needsValue: string;
  set: string;
  setName: (name: string) => string;
  clear: (name: string) => string;
  remove: (name: string) => string;
  addItem: (name: string) => string;
  /** A list item's name, counted from 1. */
  item: (position: number) => string;
  items: (count: number) => string;
  fields: (count: number) => string;
  /** An object with some of its fields filled in. */
  fieldsSet: (set: number, total: number) => string;
};

export const defaultVariablesFormLabels: VariablesFormLabels = {
  title: 'Variables',
  editAs: 'Edit variables as',
  form: 'Form',
  json: 'JSON',
  noVariables: 'This operation takes no variables.',
  syntaxError: 'The operation has a syntax error, so its variables cannot be read.',
  notSet: 'Not set',
  needsValue: 'Needs a value.',
  set: 'Set',
  setName: name => `Set ${name}`,
  clear: name => `Clear ${name}`,
  remove: name => `Remove ${name}`,
  addItem: name => `Add an item to ${name}`,
  item: position => `Item ${position}`,
  items: count => plural(count, 'item'),
  fields: count => plural(count, 'field'),
  fieldsSet: (set, total) => `${set} of ${total} set`,
};
