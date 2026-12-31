export type HeadersEditorLabels = {
  /** Over the headers of the document on screen. */
  documentTitle: string;
  /** Over the person's own headers that every document is sent with. */
  everyDocumentTitle: string;
  /** Over the headers the host provides. */
  provided: string;
  /** The switch between rows and JSON, for the group with this title. */
  editAs: (group: string) => string;
  rows: string;
  json: string;
  nameLabel: string;
  namePlaceholder: string;
  valueLabel: string;
  valuePlaceholder: string;
  /** Names the switch that turns a header on or off. */
  send: (name: string) => string;
  /** Read after a header that one in a group above takes the place of. */
  replaced: string;
  remove: string;
  add: string;
  /** Under the JSON when it is not an object. */
  notObject: string;
  /** Under the JSON when a value is an object or a list. */
  notString: string;
  /** Under the JSON when it does not parse and the parser gives no words of its own. */
  invalid: string;
  /** Names the JSON editor of the group with this title, for assistive technology. */
  jsonLabel: (group: string) => string;
};

export const defaultHeadersEditorLabels: HeadersEditorLabels = {
  documentTitle: 'This document',
  everyDocumentTitle: 'All documents',
  provided: 'Headers provided for you',
  editAs: group => `Edit the headers for ${group.toLowerCase()} as`,
  rows: 'Key and value rows',
  json: 'JSON',
  nameLabel: 'Header name',
  namePlaceholder: 'Header',
  valueLabel: 'Header value',
  valuePlaceholder: 'Value',
  send: name => (name ? `Send ${name}` : 'Send this header'),
  replaced: 'Replaced by a header above',
  remove: 'Remove header',
  add: 'Add header',
  notObject: 'Headers must be an object.',
  notString: 'Header values must be strings.',
  invalid: 'Invalid JSON5.',
  jsonLabel: group => `Headers for ${group.toLowerCase()} as JSON`,
};
