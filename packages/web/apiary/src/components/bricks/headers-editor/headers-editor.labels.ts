export type HeadersEditorLabels = {
  /** Over the person's own headers. */
  title: string;
  /** Over the headers the host provides. */
  provided: string;
  /** The switch between rows and JSON. */
  editAs: string;
  rows: string;
  json: string;
  nameLabel: string;
  namePlaceholder: string;
  valueLabel: string;
  valuePlaceholder: string;
  /** Names the switch that turns a header on or off. */
  send: (name: string) => string;
  /** Read after a provided header that one of the person's own takes the place of. */
  replaced: string;
  remove: string;
  add: string;
  /** Under the JSON when it is not an object. */
  notObject: string;
  /** Under the JSON when a value is an object or a list. */
  notString: string;
  /** Under the JSON when it does not parse and the parser gives no words of its own. */
  invalid: string;
  /** Names the JSON editor for assistive technology. */
  jsonLabel: string;
};

export const defaultHeadersEditorLabels: HeadersEditorLabels = {
  title: 'Custom headers',
  provided: 'Headers provided for you',
  editAs: 'Edit custom headers as',
  rows: 'Key and value rows',
  json: 'JSON',
  nameLabel: 'Header name',
  namePlaceholder: 'Header',
  valueLabel: 'Header value',
  valuePlaceholder: 'Value',
  send: name => (name ? `Send ${name}` : 'Send this header'),
  replaced: 'Replaced by your header',
  remove: 'Remove header',
  add: 'Add header',
  notObject: 'Headers must be an object.',
  notString: 'Header values must be strings.',
  invalid: 'Invalid JSON5.',
  jsonLabel: 'Custom headers as JSON',
};
