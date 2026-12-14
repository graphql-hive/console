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
  recentRuns: 'Recent runs',
  recentRunsKind: 'history',
  recentRunsEmpty: 'Nothing has run here yet.',
  noResponse: 'no response',
  duration: ms => (ms < 1000 ? `${ms} ms` : `${(ms / 1000).toFixed(1)} s`),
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
