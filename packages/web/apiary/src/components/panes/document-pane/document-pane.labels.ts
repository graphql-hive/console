export type DocumentPaneLabels = {
  /** Key hint in the footer of the Variables, Headers and Extensions popovers. */
  hintClose: string;
  /** Key hint for running from inside the Variables, Headers and Extensions popovers. */
  hintRun: string;
  variables: string;
  headers: string;
  extensions: string;
  /** Beside the switch that lists the fields a selection leaves out, in Inline fields. */
  unusedFields: string;
  more: string;
  save: string;
  saveToCollection: string;
  /** Under the controls while the operation is a mutation that will reach the endpoint. */
  mutationWarning: string;
  copyCurl: string;
  /** Under Copy as cURL when operations run in the browser. */
  copyCurlNeedsEndpoint: string;
  copiedCurl: string;
  stop: string;
  run: string;
  runOperation: (name: string) => string;
  /** The switch of root operation for an empty document in Inline fields. */
  operationType: string;
  query: string;
  mutation: string;
  subscription: string;
  loadingSchema: string;
  noSchemaTitle: string;
  noSchemaBody: string;
  saveName: string;
  saveCollection: string;
  saveNoCollections: string;
  saveCancel: string;
  /** The last entry in the save form's collections, which asks for a name. */
  newCollection: string;
  newCollectionName: string;
  /** In More, for a document saved in a collection. */
  deleteOperation: string;
  /** The ask before deleting, given the operation's and the collection's names. */
  deleteConfirmTitle: (name: string, collection: string) => string;
  deleteConfirmBody: string;
  deleteConfirmCancel: string;
  deleteConfirm: string;
  /** Names the editor for assistive technology. */
  editorLabel: string;
  /** Read after the editor's name. Tab indents in it, so this says how to leave. */
  editorLeave: string;
  /** Read after that in the Inline fields view, given the keys that open field search. */
  editorFindField: (keys: string) => string;
};

export const defaultDocumentPaneLabels: DocumentPaneLabels = {
  hintClose: 'close',
  hintRun: 'run, stays open',
  variables: 'Variables',
  headers: 'Headers',
  extensions: 'Extensions',
  unusedFields: 'Unused',
  more: 'More',
  save: 'Save',
  saveToCollection: 'Save to collection',
  mutationWarning: 'This is a mutation. Running it changes data at the endpoint.',
  copyCurl: 'Copy as cURL',
  copyCurlNeedsEndpoint: 'Needs an endpoint address',
  copiedCurl: 'Copied as cURL',
  stop: 'Stop',
  run: 'Run',
  runOperation: name => `Run ${name}`,
  operationType: 'Operation type',
  query: 'Query',
  mutation: 'Mutation',
  subscription: 'Subscription',
  loadingSchema: 'Loading the schema',
  noSchemaTitle: 'No schema yet.',
  noSchemaBody:
    'Inline fields lists the fields of the schema to tick. Once a schema is loaded, its fields show up here.',
  saveName: 'Name',
  saveCollection: 'Collection',
  saveNoCollections: 'There are no collections yet.',
  saveCancel: 'Cancel',
  newCollection: 'New collection',
  newCollectionName: 'Collection name',
  deleteOperation: 'Delete',
  deleteConfirmTitle: (name, collection) => `Delete ${name} from ${collection}?`,
  deleteConfirmBody: 'Everyone who opens this collection loses it.',
  deleteConfirmCancel: 'Cancel',
  deleteConfirm: 'Delete',
  editorLabel: 'Operation',
  editorLeave: 'Press Escape, then Tab, to leave the editor.',
  editorFindField: keys => `Press ${keys} to find a field to add or remove.`,
};
