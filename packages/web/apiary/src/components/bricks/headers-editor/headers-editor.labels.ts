export type HeadersEditorLabels = {
  title: string;
  /** The switch between rows and JSON. */
  editAs: string;
  rows: string;
  json: string;
  nameLabel: string;
  namePlaceholder: string;
  valueLabel: string;
  valuePlaceholder: string;
  remove: string;
  add: string;
  /** Under the JSON when it is not an object. */
  notObject: string;
  /** Under the JSON when a value is an object or a list. */
  notString: string;
  /** Under the JSON when it does not parse and the parser gives no words of its own. */
  invalid: string;
};

export const defaultHeadersEditorLabels: HeadersEditorLabels = {
  title: 'Headers',
  editAs: 'Edit headers as',
  rows: 'Key and value rows',
  json: 'JSON',
  nameLabel: 'Header name',
  namePlaceholder: 'Header',
  valueLabel: 'Header value',
  valuePlaceholder: 'Value',
  remove: 'Remove header',
  add: 'Add header',
  notObject: 'Headers must be an object.',
  notString: 'Header values must be strings.',
  invalid: 'Invalid JSON5.',
};
