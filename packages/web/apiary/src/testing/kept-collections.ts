import { useState } from 'react';
import type { OperationCollection } from '../components/bricks/operations-list/operations-list';
import type { ApiaryCollections } from '../store/slices/data/types';

let made = 0;
const nextId = (kind: string) => `${kind}-${(made += 1)}`;

/**
 * Collections kept in the preview's memory, with every change a host can offer. What a real host
 * does with its API, this does with a list in state, so each action can be tried in foundry.
 */
export const useKeptCollections = (
  initial: readonly OperationCollection[],
  note?: string,
): ApiaryCollections => {
  const [list, setList] = useState(initial);

  const change = (
    collectionId: string,
    update: (collection: OperationCollection) => OperationCollection,
  ) =>
    setList(current =>
      current.map(collection => (collection.id === collectionId ? update(collection) : collection)),
    );

  return {
    list,
    note,
    onSave: ({ name, collectionId, operationId, query, variables }) => {
      const id = operationId ?? nextId('operation');
      change(collectionId, collection => ({
        ...collection,
        operations: operationId
          ? collection.operations.map(operation =>
              operation.id === operationId ? { ...operation, name, query, variables } : operation,
            )
          : [...collection.operations, { id, name, query, variables }],
      }));
      return Promise.resolve({ operationId: id });
    },
    onCreate: name => {
      const id = nextId('collection');
      setList(current => [...current, { id, name, operations: [] }]);
      return { id };
    },
    onRename: (collectionId, name) => change(collectionId, collection => ({ ...collection, name })),
    onDelete: collectionId =>
      setList(current => current.filter(collection => collection.id !== collectionId)),
    onRenameOperation: ({ collectionId, operationId }, name) =>
      change(collectionId, collection => ({
        ...collection,
        operations: collection.operations.map(operation =>
          operation.id === operationId ? { ...operation, name } : operation,
        ),
      })),
    onDeleteOperation: ({ collectionId, operationId }) =>
      change(collectionId, collection => ({
        ...collection,
        operations: collection.operations.filter(operation => operation.id !== operationId),
      })),
  };
};
