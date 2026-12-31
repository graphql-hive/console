import { useState } from 'react';
import { Button, Field, Form, Input, Select } from '@graphql-hive/honeycomb-primitives';
import type { ApiaryCollections } from '../../../store/slices/data/types';
import { Scoped } from '../../primitives/scoped/scoped';
import type { DocumentPaneLabels } from './document-pane.labels';
import { documentPaneStyles as styles } from './document-pane.css';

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

/** Where SaveForm says to save: a collection the host keeps, or a new one by its name. */
export type SaveTarget = { name: string } & ({ collectionId: string } | { newCollection: string });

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
 * Asks for a name and a collection for a document that is not saved yet. Opens from More. With no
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
  const existing =
    collections.list.find(entry => entry.id === picked) ?? collections.list[0] ?? undefined;
  const creating = canCreate && (picked === NEW || existing === undefined);
  const ready =
    value.trim() !== '' && (creating ? collectionName.trim() !== '' : existing !== undefined);

  const submit = () => {
    if (!ready) return;
    if (creating) onSave({ name: value.trim(), newCollection: collectionName.trim() });
    else if (existing) onSave({ name: value.trim(), collectionId: existing.id });
  };

  const options = [
    ...collections.list.map(entry => ({ value: entry.id, label: entry.name })),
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
          {collections.list.length > 0 ? (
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
