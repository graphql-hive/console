import { useMemo } from 'react';
import { useStore } from 'zustand';
import { useShallow } from 'zustand/react/shallow';
import { useApiaryStore } from '../../../state/apiary-store-context';
import { isUnsaved, type AppState } from '../../../store';
import { firstOperationName } from '../operations-list/document-operations';

export type OpenDocumentEntry = {
  id: string;
  title?: string;
  savedIn?: string;
  /** The host's id for the operation it is saved as. */
  savedAs?: string;
  unsaved: boolean;
};

/**
 * What the tabs or the list show of each open document. Read as one flat row of values, five a document, so
 * the group renders again when a name or an unsaved mark changes and not for every key typed.
 */
export const useOpenDocumentEntries = (canSave: boolean): OpenDocumentEntry[] => {
  const flat = useStore(
    useApiaryStore(),
    useShallow((state: AppState) =>
      state.documents.flatMap(document => {
        // The entry of the document on screen is only refreshed when another takes its place.
        const live = document.id === state.activeDocumentId ? state : document;
        return [
          document.id,
          document.title ?? firstOperationName(live.query),
          live.savedCopy?.collectionId,
          live.savedCopy?.operationId,
          // Where nothing can be saved there is nothing to lose track of.
          canSave && isUnsaved(live),
        ];
      }),
    ),
  );
  return useMemo(() => {
    const entries: OpenDocumentEntry[] = [];
    for (let at = 0; at < flat.length; at += 5) {
      entries.push({
        id: flat[at] as string,
        title: flat[at + 1] as string | undefined,
        savedIn: flat[at + 2] as string | undefined,
        savedAs: flat[at + 3] as string | undefined,
        unsaved: flat[at + 4] === true,
      });
    }
    return entries;
  }, [flat]);
};
