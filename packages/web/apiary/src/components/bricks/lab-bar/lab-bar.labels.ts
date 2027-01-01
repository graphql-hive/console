export type LabBarLabels = {
  view: string;
  /** The view with the side panel. Its icon's tooltip, over `sidePanelNote`. */
  sidePanel: string;
  sidePanelNote: string;
  /** The view with no panel, where fields are ticked in the document. */
  inlineFields: string;
  inlineFieldsNote: string;
  /** Over the Live and Mock switch when the host has no endpoint to send to. */
  liveDisabled: string;
  /** The Live and Mock switch, for screen readers. */
  mode: string;
  live: string;
  mock: string;
  /** In place of the endpoint while mocking. */
  mocking: string;
  /** In place of the endpoint when operations run against a schema in the browser. */
  local: string;
  preflight: string;
  /** Under the preflight script: drops what was typed and closes the sheet. */
  preflightCancel: string;
  /** Under the preflight script: saves what was typed, for everyone it is shared with. */
  preflightSave: string;
  /** On the Preflight button while the script has changes that are not saved. */
  preflightUnsaved: string;
  /** The title of the sheet the preflight script opens in. */
  preflightScript: string;
  envVariables: string;
  /** Names the close button of the Env variables and preflight sheets. */
  sheetClose: string;
  /** The key drawn beside that button. */
  sheetCloseKey: string;
  settings: string;
  settingsNote: string;
  theme: string;
  themeHive: string;
  themeBlueprint: string;
  themeSynthwave: string;
  themeComputing: string;
  appearance: string;
  appearanceSystem: string;
  appearanceLight: string;
  appearanceDark: string;
  credentials: string;
  credentialsNote: string;
  credentialsSameOrigin: string;
  credentialsInclude: string;
  credentialsOmit: string;
  timeout: string;
  timeoutNote: string;
  useGet: string;
  useGetNote: string;
  openDocuments: string;
  openDocumentsNote: string;
  openDocumentsTabs: string;
  openDocumentsList: string;
  subscriptions: string;
  subscriptionsNote: string;
  protocolSse: string;
  protocolGraphqlSse: string;
  protocolWs: string;
  protocolLegacyWs: string;
};

export const defaultLabBarLabels: LabBarLabels = {
  view: 'View',
  sidePanel: 'Side panel',
  sidePanelNote: 'Schema, Builder and Operations beside the document.',
  inlineFields: 'Inline fields',
  inlineFieldsNote: 'Tick fields right in the document.',
  liveDisabled: 'There is no endpoint to send to, so Lab answers with made-up data.',
  mode: 'Where operations are sent',
  live: 'Live',
  mock: 'Mock',
  mocking: 'Answers are made up from the schema',
  local: 'Runs in this browser',
  preflight: 'Preflight',
  preflightCancel: 'Cancel',
  preflightSave: 'Save',
  preflightUnsaved: 'Unsaved changes',
  preflightScript: 'Preflight script',
  envVariables: 'Env variables',
  sheetClose: 'Close',
  sheetCloseKey: 'esc',
  settings: 'Lab settings',
  settingsNote: 'Kept in this browser.',
  theme: 'Theme',
  themeHive: 'Hive',
  themeBlueprint: 'Blueprint',
  themeSynthwave: 'Synthwave',
  themeComputing: 'Computing',
  appearance: 'Appearance',
  appearanceSystem: 'System',
  appearanceLight: 'Light',
  appearanceDark: 'Dark',
  credentials: 'Credentials',
  credentialsNote: 'Whether cookies are sent with each request.',
  credentialsSameOrigin: 'Same-origin',
  credentialsInclude: 'Include',
  credentialsOmit: 'Omit',
  timeout: 'Timeout, in seconds',
  timeoutNote: 'How long a query or mutation may take. 0 is no limit.',
  useGet: 'Use GET for queries',
  useGetNote: 'Mutations always use POST.',
  openDocuments: 'Open documents',
  openDocumentsNote: 'As tabs over the editor, or in a list beside Run.',
  openDocumentsTabs: 'Tabs',
  openDocumentsList: 'List',
  subscriptions: 'Subscriptions',
  subscriptionsNote:
    'graphql-sse uses the subscriptions endpoint when one is set, and the main endpoint otherwise.',
  protocolSse: 'Server-sent events',
  protocolGraphqlSse: 'graphql-sse',
  protocolWs: 'WebSocket',
  protocolLegacyWs: 'Legacy WebSocket',
};
