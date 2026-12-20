import { useLabels } from '../labels/use-labels';
import type { HostAnswer, SavedOperationRef } from '../store/slices/data/types';
import { useApiaryStore } from './apiary-store-context';
import { useNotify } from './notify-context';
import { useAppValue } from './use-app-store';

type SaveTo = { name: string; collectionId: string };

/**
 * The host's collections, and each change it offers as a function that asks the host, waits for
 * its answer and then brings the open documents in line. A change the host does not offer is
 * undefined. Every function resolves to whether the host made the change; a refusal is a toast.
 */
export const useCollections = () => {
  const collections = useAppValue('data').collections;
  const store = useApiaryStore();
  const notify = useNotify();
  const labels = useLabels('collections');

  const ask = async <T>(call: () => HostAnswer<T> | T, failed: string) => {
    try {
      return { done: true as const, answer: (await call()) ?? undefined };
    } catch {
      notify({ tone: 'danger', title: failed });
      return { done: false as const };
    }
  };

  const collectionName = (id: string) =>
    collections?.list.find(collection => collection.id === id)?.name ?? id;
  const operationName = ({ collectionId, operationId }: SavedOperationRef) =>
    collections?.list
      .find(collection => collection.id === collectionId)
      ?.operations.find(operation => operation.id === operationId)?.name ?? operationId;

  const { onSave, onCreate, onRename, onDelete, onRenameOperation, onDeleteOperation } =
    collections ?? {};

  return {
    collections,

    /** Saves an open document; a document already saved there is saved over. */
    save:
      onSave &&
      (async (documentId: string, to: SaveTo) => {
        const state = store.getState();
        const document =
          documentId === state.activeDocumentId
            ? state
            : state.documents.find(candidate => candidate.id === documentId);
        if (!document) return false;
        const operationId =
          document.savedCopy?.collectionId === to.collectionId
            ? document.savedCopy.operationId
            : undefined;
        // What is handed over is what gets marked saved, so typing during the save stays unsaved.
        const { query, variables, headers, extensions } = document;
        const content = { query, variables, headers, extensions };
        const result = await ask(
          () => onSave({ ...to, operationId, ...content }),
          labels.saveFailed(to.name),
        );
        if (!result.done) return false;
        store.getState().markSaved(documentId, {
          collectionId: to.collectionId,
          operationId: result.answer?.operationId ?? operationId,
          ...content,
        });
        return true;
      }),

    /** Resolves to the new collection's id, or undefined when the host refused. */
    create:
      onCreate &&
      (async (name: string) => {
        const result = await ask(() => onCreate(name), labels.createFailed(name));
        return result.done ? result.answer?.id : undefined;
      }),

    rename:
      onRename &&
      (async (collectionId: string, name: string) =>
        (
          await ask(
            () => onRename(collectionId, name),
            labels.renameFailed(collectionName(collectionId)),
          )
        ).done),

    remove:
      onDelete &&
      (async (collectionId: string) => {
        const result = await ask(
          () => onDelete(collectionId),
          labels.deleteFailed(collectionName(collectionId)),
        );
        if (result.done) store.getState().forgetSaved({ collectionId });
        return result.done;
      }),

    renameOperation:
      onRenameOperation &&
      (async (operation: SavedOperationRef, name: string) => {
        const result = await ask(
          () => onRenameOperation(operation, name),
          labels.renameOperationFailed(operationName(operation)),
        );
        if (result.done) store.getState().retitleSaved(operation, name);
        return result.done;
      }),

    removeOperation:
      onDeleteOperation &&
      (async (operation: SavedOperationRef) => {
        const result = await ask(
          () => onDeleteOperation(operation),
          labels.deleteOperationFailed(operationName(operation)),
        );
        if (result.done) store.getState().forgetSaved(operation);
        return result.done;
      }),
  };
};
