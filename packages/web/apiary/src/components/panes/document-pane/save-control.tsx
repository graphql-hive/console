import { useState } from 'react';
import { Button, Field, Form, Input, Popover, Select } from '@graphql-hive/honeycomb-primitives';
import type { ApiaryCollections } from '../../../store/slices/data/types';
import { Scoped } from '../../primitives/scoped/scoped';
import type { DocumentPaneLabels } from './document-pane.labels';
import { documentPaneStyles as styles } from './document-pane.css';

/** Where SaveForm says to save: a collection the host keeps, or a new one by its name. */
export type SaveTarget = { name: string } & ({ collectionId: string } | { newCollection: string });

type SaveControlProps = {
  /** The collection the document is saved in, or nothing for a new document. */
  savedIn?: string;
  /** The document differs from what was saved. */
  changed: boolean;
  /** A save is with the host. */
  saving: boolean;
  /** The document's name, which a new document's form starts from. */
  name: string;
  /** The host's collections, for a new document's form. Without them a new document has no Save. */
  collections?: ApiaryCollections;
  canCreate: boolean;
  onSave: (to: SaveTarget) => void;
  labels: DocumentPaneLabels;
};

/**
 * Save, in the editor's corner. A document in a collection saves at once, and a dot says it has
 * changes to save. A new document opens SaveForm, which asks for a name and a collection.
 */
export const SaveControl = ({
  savedIn,
  changed,
  saving,
  name,
  collections,
  canCreate,
  onSave,
  labels,
}: SaveControlProps) => {
  const [open, setOpen] = useState(false);
  if (savedIn !== undefined) {
    return (
      <Button
        iconOnly
        variant="ghost"
        size="sm"
        icon="floppy-disk"
        label={labels.save}
        dot={changed}
        disabled={!changed || saving}
        onClick={() => onSave({ name, collectionId: savedIn })}
      />
    );
  }
  if (!collections) return null;
  return (
    <Popover
      label={labels.saveToCollection}
      side="top"
      align="end"
      open={open}
      onOpenChange={setOpen}
      trigger={
        <Button
          iconOnly
          variant="ghost"
          size="sm"
          icon="folder-simple-plus"
          label={labels.saveToCollection}
          disabled={saving}
        />
      }
    >
      <SaveForm
        collections={collections}
        canCreate={canCreate}
        name={name}
        onSave={to => {
          setOpen(false);
          onSave(to);
        }}
        onCancel={() => setOpen(false)}
        labels={labels}
      />
    </Popover>
  );
};

type SaveFormProps = {
  collections: ApiaryCollections;
  /** The host can make a collection, so the form offers New collection. */
  canCreate: boolean;
  /** The document's name, which the form starts from. */
  name: string;
  onSave: (to: SaveTarget) => void;
  onCancel: () => void;
  labels: DocumentPaneLabels;
};

// Not an id a host would use, so it never stands for one of its collections.
const NEW = '\u0000new';

/**
 * Asks for a name and a collection for a document that is not saved yet. With no
 * collections yet, a host that can make one gets the new collection's name in place of the list.
 */
export const SaveForm = ({
  collections,
  canCreate,
  name,
  onSave,
  onCancel,
  labels,
}: SaveFormProps) => {
  const [typed, setTyped] = useState<string>();
  const [picked, setPicked] = useState<string>();
  const [collectionName, setCollectionName] = useState('');

  const value = typed ?? name;
  const writable = collections.list.filter(entry => !entry.readOnly);
  const existing = writable.find(entry => entry.id === picked) ?? writable[0] ?? undefined;
  const creating = canCreate && (picked === NEW || existing === undefined);
  const ready =
    value.trim() !== '' && (creating ? collectionName.trim() !== '' : existing !== undefined);

  const submit = () => {
    if (!ready) return;
    if (creating) onSave({ name: value.trim(), newCollection: collectionName.trim() });
    else if (existing) onSave({ name: value.trim(), collectionId: existing.id });
  };

  const options = [
    ...writable.map(entry => ({ value: entry.id, label: entry.name })),
    ...(canCreate ? [{ value: NEW, label: labels.newCollection }] : []),
  ];

  return (
    <Scoped>
      <div className={styles.saveForm}>
        <Form
          size="sm"
          onSubmit={submit}
          actions={[
            { label: labels.saveCancel, variant: 'ghost', onClick: onCancel },
            { label: labels.save, submit: true, disabled: !ready },
          ]}
        >
          <Field label={labels.saveName}>
            <Input value={value} onChange={event => setTyped(event.currentTarget.value)} />
          </Field>
          {writable.length > 0 ? (
            <Field label={labels.saveCollection} help={creating ? undefined : collections.note}>
              <Select
                aria-label={labels.saveCollection}
                value={creating || !existing ? NEW : existing.id}
                onValueChange={setPicked}
                options={options}
              />
            </Field>
          ) : canCreate ? null : (
            <Field label={labels.saveCollection}>
              <span className={styles.saveNote}>{labels.saveNoCollections}</span>
            </Field>
          )}
          {creating ? (
            <Field label={labels.newCollectionName} help={collections.note}>
              <Input
                value={collectionName}
                onChange={event => setCollectionName(event.currentTarget.value)}
              />
            </Field>
          ) : null}
        </Form>
      </div>
    </Scoped>
  );
};
