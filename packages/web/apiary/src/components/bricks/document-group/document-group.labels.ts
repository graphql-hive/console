export type DocumentGroupLabels = {
  /** A tab's name when it has none and its document has no named operation. */
  untitled: string;
  /** The tab list, for screen readers. */
  tabs: string;
  /** Names the pane for assistive technology. */
  region: string;
  unsaved: string;
  close: (title: string) => string;
  /** Asked before closing a saved document with unsaved changes. */
  closeConfirmTitle: (title: string) => string;
  closeConfirmBody: string;
  closeConfirmCancel: string;
  closeConfirmDiscard: string;
  closeConfirmSave: string;
  rename: string;
  /** Names the button that renames a document in the list of open documents. */
  renameDocument: (title: string) => string;
  /** Heads the list of open documents, and names the chip that opens it. */
  openDocuments: string;
  /** On the chip, when a document that is not on screen has unsaved changes. */
  othersUnsaved: string;
  envVariables: string;
  closeEnvVariables: string;
  preflight: string;
  closePreflight: string;
  /** The way to another operation in Inline fields. */
  picker: string;
  newOperation: string;
  allOperations: string;
  emptyTitle: string;
  /** Takes the keys that open the operations, as drawn: `⌘O`. */
  emptyBody: (keys: string) => string;
};

export const defaultDocumentGroupLabels: DocumentGroupLabels = {
  untitled: 'Untitled',
  tabs: 'Open operations',
  region: 'Operation',
  unsaved: 'Unsaved changes',
  close: title => `Close ${title}`,
  closeConfirmTitle: title => `${title} has unsaved changes`,
  closeConfirmBody: 'Closing the tab loses them unless you save first.',
  closeConfirmCancel: 'Cancel',
  closeConfirmDiscard: 'Discard',
  closeConfirmSave: 'Save and close',
  rename: 'Tab name',
  renameDocument: title => `Rename ${title}`,
  openDocuments: 'Open documents',
  othersUnsaved: 'Other documents have unsaved changes',
  envVariables: 'Env variables',
  closeEnvVariables: 'Close Env variables',
  preflight: 'Preflight script',
  closePreflight: 'Close Preflight script',
  picker: 'Operations',
  newOperation: 'New operation',
  allOperations: 'All operations',
  emptyTitle: 'No operation open',
  emptyBody: keys =>
    `Start a new one, or press ${keys} to open one from a collection or a recent run.`,
};
