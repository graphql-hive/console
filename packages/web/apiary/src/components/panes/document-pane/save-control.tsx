import { useState, type FormEvent } from 'react';
import { Button, Input, Popover, Select } from '@graphql-hive/honeycomb-primitives';
import { scope } from '../../../theme/scope';
import { documentPaneStyles as styles } from './document-pane.css';

/** Saving the open document to a collection. The host keeps the collections and does the saving. */
export type DocumentSave = {
  collections: readonly { id: string; name: string }[];
  /** The id of the collection the open document is saved in. Without it, Save asks for one. */
  savedIn?: string;
  /** Whether the document differs from what is saved. Save is disabled while it does not. */
  changed?: boolean;
  /** A line under the collection, such as who can see it. */
  note?: string;
  onSave: (save: { name: string; collectionId: string }) => void;
};

/** Save for a saved document; "Save to collection", which asks for a name and a collection, for a new one. */
export const SaveControl = ({ save, name }: { save: DocumentSave; name: string }) => {
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState<string>();
  const [picked, setPicked] = useState<string>();

  if (save.savedIn !== undefined) {
    const collectionId = save.savedIn;
    return (
      <Button
        variant="secondary"
        size="sm"
        disabled={!save.changed}
        onClick={() => save.onSave({ name, collectionId })}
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
    save.onSave({ name: value.trim(), collectionId: collection.id });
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
