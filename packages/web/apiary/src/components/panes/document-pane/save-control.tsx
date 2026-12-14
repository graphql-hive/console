import { useState, type FormEvent } from 'react';
import { Button, Input, Select } from '@graphql-hive/honeycomb-primitives';
import { useLabels } from '../../../labels/use-labels';
import { useApiaryStore } from '../../../state';
import { useNotify } from '../../../state/notify-context';
import { scope } from '../../../theme/scope';
import type { DocumentPaneLabels } from './document-pane.labels';
import { documentPaneStyles as styles } from './document-pane.css';

/**
 * Saving a document to a collection. The host keeps the collections and does the saving; which
 * collection a document is saved in, and whether it has changed since, is kept with the document.
 */
export type DocumentSave = {
  collections: readonly { id: string; name: string }[];
  /** A line under the collection, such as who can see it. */
  note?: string;
  /**
   * `operationId` is set when the save goes over an operation the host already keeps. Return a
   * promise and the document stays unsaved until it resolves; if it rejects, a toast says the
   * save failed. It may resolve with the id the host gave a new operation.
   */
  onSave: (save: {
    name: string;
    collectionId: string;
    operationId?: string;
    query: string;
    variables: string;
  }) => void | Promise<void | { operationId?: string }>;
};

type SaveTo = { name: string; collectionId: string };

/**
 * Hands an open document to the host to save and, once the host has it, records what was saved
 * with the document. Resolves to whether it was saved.
 */
export const useSaveDocument = (
  save: DocumentSave | undefined,
  own?: Partial<DocumentPaneLabels>,
) => {
  const store = useApiaryStore();
  const notify = useNotify();
  const labels = useLabels('documentPane', own);
  return async (id: string, to: SaveTo): Promise<boolean> => {
    const state = store.getState();
    const document =
      id === state.activeDocumentId
        ? state
        : state.documents.find(candidate => candidate.id === id);
    if (!save || !document) return false;
    const operationId =
      document.savedCopy?.collectionId === to.collectionId
        ? document.savedCopy.operationId
        : undefined;
    // What is handed over is what gets marked saved, so typing during the save stays unsaved.
    const { query, variables } = document;
    try {
      const kept = await save.onSave({ ...to, operationId, query, variables });
      store.getState().markSaved(id, {
        collectionId: to.collectionId,
        operationId: kept?.operationId ?? operationId,
        query,
        variables,
      });
      return true;
    } catch {
      notify({ tone: 'danger', title: labels.saveFailed(to.name) });
      return false;
    }
  };
};

type SaveControlProps = {
  /** Nothing has changed since the last save, or a save is with the host. */
  disabled: boolean;
  onSave: () => void;
  labels: DocumentPaneLabels;
};

/** Save for a document that is already in a collection. A new one is saved from More, with SaveForm. */
export const SaveControl = ({ disabled, onSave, labels }: SaveControlProps) => (
  <Button variant="secondary" size="sm" disabled={disabled} onClick={onSave}>
    {labels.save}
  </Button>
);

type SaveFormProps = {
  save: DocumentSave;
  /** The document's name, which the form starts from. */
  name: string;
  onSave: (to: SaveTo) => void;
  onCancel: () => void;
  labels: DocumentPaneLabels;
};

/** Asks for a name and a collection for a document that is not saved yet. Opens from More. */
export const SaveForm = ({ save, name, onSave, onCancel, labels }: SaveFormProps) => {
  const [typed, setTyped] = useState<string>();
  const [picked, setPicked] = useState<string>();

  const value = typed ?? name;
  const collection =
    save.collections.find(entry => entry.id === picked) ?? save.collections[0] ?? undefined;
  const ready = value.trim() !== '' && collection !== undefined;

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!ready) return;
    onSave({ name: value.trim(), collectionId: collection.id });
  };

  return (
    <div {...scope}>
      <form className={styles.saveForm} onSubmit={submit}>
        <label className={styles.saveField}>
          <span className={styles.saveLabel}>{labels.saveName}</span>
          <Input value={value} onChange={event => setTyped(event.currentTarget.value)} />
        </label>
        <div className={styles.saveField}>
          <span className={styles.saveLabel}>{labels.saveCollection}</span>
          {collection ? (
            <Select
              aria-label={labels.saveCollection}
              value={collection.id}
              onValueChange={setPicked}
              options={save.collections.map(entry => ({ value: entry.id, label: entry.name }))}
            />
          ) : (
            <span className={styles.saveNote}>{labels.saveNoCollections}</span>
          )}
          {save.note ? <span className={styles.saveNote}>{save.note}</span> : null}
        </div>
        <div className={styles.saveActions}>
          <Button variant="ghost" size="sm" type="button" onClick={onCancel}>
            {labels.saveCancel}
          </Button>
          <Button variant="primary" size="sm" type="submit" disabled={!ready}>
            {labels.save}
          </Button>
        </div>
      </form>
    </div>
  );
};
