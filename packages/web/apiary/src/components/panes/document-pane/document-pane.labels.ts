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
  save: string;
  /** Names Save for a document that is in no collection yet, and the form it opens. */
  saveToCollection: string;
  /** Under the controls while the operation is a mutation that will reach the endpoint. */
  mutationWarning: string;
  copyCurl: string;
  /** Names Copy as cURL while operations run in the browser, when it is off. */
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
  save: 'Save',
  saveToCollection: 'Save to collection',
  mutationWarning: 'This is a mutation. Running it changes data at the endpoint.',
  copyCurl: 'Copy as cURL',
  copyCurlNeedsEndpoint: 'Copy as cURL needs an endpoint address',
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
  editorLabel: 'Operation',
  editorLeave: 'Press Escape, then Tab, to leave the editor.',
  editorFindField: keys => `Press ${keys} to find a field to add or remove.`,
};
