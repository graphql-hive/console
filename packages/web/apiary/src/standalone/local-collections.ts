import { createStore } from 'zustand/vanilla';
import type {
  OperationCollection,
  SavedOperation,
} from '../components/bricks/operations-list/operations-list';
import type { ApiaryCollections } from '../store/slices/data/types';

type Handlers = Required<
  Pick<
    ApiaryCollections,
    'onSave' | 'onCreate' | 'onRename' | 'onDelete' | 'onRenameOperation' | 'onDeleteOperation'
  >
>;

// Not randomUUID: a page served over plain HTTP does not have it.
const newId = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(12)), byte =>
    byte.toString(16).padStart(2, '0'),
  ).join('');

/**
 * Collections for a page with no server to keep them: the ones from the server's config, which
 * stay as they are, then the person's own, which `save` stores on every change.
 */
export const createLocalCollections = ({
  config,
  saved,
  save,
}: {
  config: readonly OperationCollection[];
  saved: readonly OperationCollection[];
  save: (own: OperationCollection[]) => void;
}) => {
  const configIds = new Set(config.map(collection => collection.id));
  const store = createStore<{ own: OperationCollection[]; list: OperationCollection[] }>(() => {
    const own = saved.filter(collection => !configIds.has(collection.id));
    return { own, list: [...config, ...own] };
  });

  const change = (update: (own: OperationCollection[]) => OperationCollection[]) => {
    const own = update(store.getState().own);
    store.setState({ own, list: [...config, ...own] });
    save(own);
  };

  // The UI never offers a change to a config collection, so reaching this for one is a bug.
  const own = (collectionId: string) => {
    if (!store.getState().own.some(collection => collection.id === collectionId)) {
      throw new Error(`Collection ${collectionId} cannot be changed`);
    }
  };

  const changeOne = (
    collectionId: string,
    update: (collection: OperationCollection) => Partial<OperationCollection>,
  ) => {
    own(collectionId);
    change(all =>
      all.map(collection =>
        collection.id === collectionId ? { ...collection, ...update(collection) } : collection,
      ),
    );
  };

  const changeOperations = (
    collectionId: string,
    update: (operations: readonly SavedOperation[]) => readonly SavedOperation[],
  ) => changeOne(collectionId, collection => ({ operations: update(collection.operations) }));

  const handlers: Handlers = {
    onCreate: name => {
      const id = newId();
      change(all => [...all, { id, name, operations: [] }]);
      return { id };
    },
    onRename: (collectionId, name) => changeOne(collectionId, () => ({ name })),
    onDelete: collectionId => {
      own(collectionId);
      change(all => all.filter(collection => collection.id !== collectionId));
    },
    onSave: ({ collectionId, operationId, ...content }) => {
      const id = operationId ?? newId();
      changeOperations(collectionId, operations =>
        operations.some(operation => operation.id === id)
          ? operations.map(operation => (operation.id === id ? { id, ...content } : operation))
          : [...operations, { id, ...content }],
      );
      return Promise.resolve({ operationId: id });
    },
    onRenameOperation: ({ collectionId, operationId }, name) =>
      changeOperations(collectionId, operations =>
        operations.map(operation =>
          operation.id === operationId ? { ...operation, name } : operation,
        ),
      ),
    onDeleteOperation: ({ collectionId, operationId }) =>
      changeOperations(collectionId, operations =>
        operations.filter(operation => operation.id !== operationId),
      ),
  };

  return { store, handlers };
};
