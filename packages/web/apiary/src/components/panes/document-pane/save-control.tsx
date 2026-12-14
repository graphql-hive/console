import { useState, type FormEvent } from 'react';
import { Button, Input, Popover, Select } from '@graphql-hive/honeycomb-primitives';
import { useApiaryStore } from '../../../state';
import { useNotify } from '../../../state/notify-context';
import { scope } from '../../../theme/scope';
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
export const useSaveDocument = (save: DocumentSave | undefined) => {
  const store = useApiaryStore();
  const notify = useNotify();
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
      notify({ tone: 'danger', title: `Could not save ${to.name}.` });
      return false;
    }
  };
};

type SaveControlProps = {
  save: DocumentSave;
  /** The document's name, which a new save starts from. */
  name: string;
  /** The id of the collection the document is saved in. Without it, Save asks for one. */
  savedIn?: string;
  /** Whether the document differs from what is saved. Save is disabled while it does not. */
  changed: boolean;
  /** A save is with the host. Save is disabled until it answers. */
  saving?: boolean;
  onSave: (to: SaveTo) => void;
};

/** Save for a saved document; "Save to collection", which asks for a name and a collection, for a new one. */
export const SaveControl = ({
  save,
  name,
  savedIn,
  changed,
  saving = false,
  onSave,
}: SaveControlProps) => {
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState<string>();
  const [picked, setPicked] = useState<string>();

  if (savedIn !== undefined) {
    return (
      <Button
        variant="secondary"
        size="sm"
        disabled={!changed || saving}
        onClick={() => onSave({ name, collectionId: savedIn })}
      >
        Save
      </Button>
    );
  }

  const value = typed ?? name;
  const collection =
    save.collections.find(entry => entry.id === picked) ?? save.collections[0] ?? undefined;
  const ready = value.trim() !== '' && collection !== undefined;

  const change = (next: boolean) => {
    setOpen(next);
    if (!next) {
      setTyped(undefined);
      setPicked(undefined);
    }
  };
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!ready) return;
    onSave({ name: value.trim(), collectionId: collection.id });
    change(false);
  };

  return (
    <Popover
      label="Save to collection"
      align="end"
      open={open}
      onOpenChange={change}
      trigger={
        <Button variant="secondary" size="sm">
          Save to collection
        </Button>
      }
    >
      <div {...scope}>
        <form className={styles.saveForm} onSubmit={submit}>
          <label className={styles.saveField}>
            <span className={styles.saveLabel}>Name</span>
            <Input value={value} onChange={event => setTyped(event.currentTarget.value)} />
          </label>
          <div className={styles.saveField}>
            <span className={styles.saveLabel}>Collection</span>
            {collection ? (
              <Select
                aria-label="Collection"
                value={collection.id}
                onValueChange={setPicked}
                options={save.collections.map(entry => ({ value: entry.id, label: entry.name }))}
              />
            ) : (
              <span className={styles.saveNote}>There are no collections yet.</span>
            )}
            {save.note ? <span className={styles.saveNote}>{save.note}</span> : null}
          </div>
          <div className={styles.saveActions}>
            <Button variant="ghost" size="sm" type="button" onClick={() => change(false)}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" type="submit" disabled={!ready}>
              Save
            </Button>
          </div>
        </form>
      </div>
    </Popover>
  );
};
