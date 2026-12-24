/** The toasts when the host refuses a change to its collections. */
export type CollectionsLabels = {
  /** Given the document's name. */
  saveFailed: (name: string) => string;
  /** Given the collection's name. */
  createFailed: (name: string) => string;
  /** Given the collection's name. */
  renameFailed: (name: string) => string;
  /** Given the collection's name. */
  deleteFailed: (name: string) => string;
  /** Given the operation's name. */
  renameOperationFailed: (name: string) => string;
  /** Given the operation's name. */
  deleteOperationFailed: (name: string) => string;
};

export const defaultCollectionsLabels: CollectionsLabels = {
  saveFailed: name => `Could not save ${name}.`,
  createFailed: name => `Could not create the collection ${name}.`,
  renameFailed: name => `Could not rename the collection ${name}.`,
  deleteFailed: name => `Could not delete the collection ${name}.`,
  renameOperationFailed: name => `Could not rename ${name}.`,
  deleteOperationFailed: name => `Could not delete ${name}.`,
};
