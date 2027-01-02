import { duration } from '../../../labels/format';

export type OperationsListLabels = {
  search: string;
  clearSearch: string;
  noMatch: string;
  /** Name for an operation or run without one. */
  untitled: string;
  inDocument: string;
  inDocumentEmpty: string;
  collections: string;
  collectionsEmpty: string;
  /** At the end of a collection's rule. */
  collectionKind: string;
  collectionEmpty: string;
  /** Names the lock after a read-only collection's name, and is what its tooltip says. */
  readOnlyCollection: string;
  /** Names the button at the end of a collection's heading that opens Rename and Delete. */
  collectionActions: (collection: string) => string;
  renameCollection: string;
  /** Names the field a collection is renamed in. */
  renameCollectionField: (collection: string) => string;
  deleteCollection: string;
  /** Given the collection and how many operations it holds, which go with it. */
  deleteCollectionTitle: (collection: string, operations: number) => string;
  deleteCollectionBody: string;
  deleteCollectionCancel: string;
  deleteCollectionConfirm: string;
  /** Names the button at the end of a saved operation's row. */
  deleteOperation: (operation: string) => string;
  /** What the row asks before the operation is deleted. */
  deleteOperationAsk: (operation: string) => string;
  deleteOperationCancel: string;
  deleteOperationConfirm: string;
  recentRuns: string;
  /** At the end of the recent runs' rule. */
  recentRunsKind: string;
  recentRunsEmpty: string;
  /** A run that got no response. */
  noResponse: string;
  /** How long a run took. */
  duration: (ms: number) => string;
  /** How long ago a run was, given whole minutes. */
  ago: (minutes: number) => string;
  newOperation: string;
  collectionsReadOnly: string;
  newOperationNote: string;
};

export const defaultOperationsListLabels: OperationsListLabels = {
  search: 'Find an operation',
  clearSearch: 'Clear',
  noMatch: 'No operation matches.',
  untitled: 'Untitled',
  inDocument: 'In this document',
  inDocumentEmpty: 'No operations yet. Write one in the editor.',
  collections: 'Collections',
  collectionsEmpty: 'No collections yet. Save an operation to start one.',
  collectionKind: 'collection',
  collectionEmpty: 'Nothing saved here yet.',
  readOnlyCollection: 'Read-only. Opening an operation makes a copy.',
  collectionActions: collection => `${collection} actions`,
  renameCollection: 'Rename',
  renameCollectionField: collection => `Rename ${collection}`,
  deleteCollection: 'Delete',
  deleteCollectionTitle: (collection, operations) =>
    operations === 0
      ? `Delete ${collection}?`
      : `Delete ${collection} and its ${operations} ${operations === 1 ? 'operation' : 'operations'}?`,
  deleteCollectionBody: 'Everyone who opens this collection loses it.',
  deleteCollectionCancel: 'Cancel',
  deleteCollectionConfirm: 'Delete',
  deleteOperation: operation => `Delete ${operation}`,
  deleteOperationAsk: operation => `Delete ${operation}?`,
  deleteOperationCancel: 'Cancel',
  deleteOperationConfirm: 'Delete',
  recentRuns: 'Recent runs',
  recentRunsKind: 'history',
  recentRunsEmpty: 'Nothing has run here yet.',
  noResponse: 'no response',
  duration,
  ago: minutes => {
    if (minutes < 1) return 'just now';
    if (minutes < 60) return `${minutes} min ago`;
    const hours = Math.floor(minutes / 60);
    return hours < 24 ? `${hours} hr ago` : `${Math.floor(hours / 24)} d ago`;
  },
  newOperation: 'New operation',
  collectionsReadOnly: 'Collections are read only for your role.',
  newOperationNote: 'Opens an empty operation in a new tab.',
};
