import { useState } from 'react';
import { Button } from '@graphql-hive/honeycomb-primitives';
import { useLabels } from '../../../labels/use-labels';
import { useAppPick } from '../../../state';
import { useCollections } from '../../../state/use-collections';
import { AskRow } from '../ask-row/ask-row';
import type { DocumentGroupLabels } from '../document-group/document-group.labels';
import {
  useOpenDocumentEntries,
  type OpenDocumentEntry,
} from '../document-group/use-open-document-entries';
import { PickerRow } from '../picker-row/picker-row';
import { RenameField } from '../rename-field/rename-field';
import { documentsListStyles as styles } from './documents-list.css';

export type DocumentsListProps = {
  /** For a host that shows the list in something that should close once a document is picked. */
  onPick?: () => void;
  /** Strings for this placement, over the provider's. */
  labels?: Partial<DocumentGroupLabels>;
};

type DocumentRowProps = {
  entry: OpenDocumentEntry & { title: string };
  /** The collection the document is saved in, by name. */
  collection?: string;
  current: boolean;
  labels: DocumentGroupLabels;
  onPick?: () => void;
};

/**
 * One open document. Rename turns the row into a field. Close asks in the row first when the
 * document is saved in a collection and has changes that would be lost.
 */
const DocumentRow = ({ entry, collection, current, labels, onPick }: DocumentRowProps) => {
  const { id, title, savedIn, savedAs, unsaved } = entry;
  const { save, renameOperation } = useCollections();
  const { selectDocument, closeDocument, renameDocument } = useAppPick(
    'selectDocument',
    'closeDocument',
    'renameDocument',
  );
  const [state, setState] = useState<'renaming' | 'asking'>();

  if (state === 'renaming') {
    return (
      <div className={styles.renaming}>
        <RenameField
          fill
          label={labels.renameDocument(title)}
          value={title}
          onDone={name => {
            setState(undefined);
            if (name === undefined || name === title) return;
            // A saved document's name is the operation's name, so the host renames that too.
            if (renameOperation && savedIn !== undefined && savedAs !== undefined && name.trim()) {
              void renameOperation({ collectionId: savedIn, operationId: savedAs }, name.trim());
            } else {
              renameDocument(id, name);
            }
          }}
        />
      </div>
    );
  }

  if (state === 'asking' && savedIn !== undefined) {
    return (
      <AskRow
        question={labels.closeConfirmTitle(title)}
        onCancel={() => setState(undefined)}
        answers={[
          { label: labels.closeConfirmCancel, onClick: () => setState(undefined) },
          { label: labels.closeConfirmDiscard, onClick: () => closeDocument(id) },
          {
            label: labels.closeConfirmSave,
            variant: 'soft',
            onClick: () => {
              void save?.(id, { name: title, collectionId: savedIn }).then(saved => {
                if (saved) closeDocument(id);
              });
            },
          },
        ]}
      />
    );
  }

  return (
    <PickerRow
      name={title}
      detail={collection ?? ''}
      active={current}
      end={
        unsaved ? <span className={styles.dot} role="img" aria-label={labels.unsaved} /> : undefined
      }
      onClick={() => {
        selectDocument(id);
        onPick?.();
      }}
      action={
        <>
          <Button
            iconOnly
            variant="ghost"
            size="xs"
            icon="pencil-simple"
            label={labels.renameDocument(title)}
            onClick={() => setState('renaming')}
          />
          <Button
            iconOnly
            variant="ghost"
            size="xs"
            icon="x"
            label={labels.close(title)}
            onClick={() =>
              unsaved && savedIn !== undefined ? setState('asking') : closeDocument(id)
            }
          />
        </>
      }
    />
  );
};

/**
 * The open documents as a list: the one on screen is marked, a dot says a document has unsaved
 * changes, and each row can be renamed or closed. The button in the head starts a new document.
 */
export const DocumentsList = ({ onPick, labels: own }: DocumentsListProps) => {
  const labels = useLabels('documentGroup', own);
  const { save, collections } = useCollections();
  const { activeDocumentId, openDocument } = useAppPick('activeDocumentId', 'openDocument');
  const entries = useOpenDocumentEntries(save !== undefined);

  return (
    <div className={styles.list}>
      <div className={styles.head}>
        <span className={styles.title}>{labels.openDocuments}</span>
        <span className={styles.count}>{entries.length}</span>
        <Button
          iconOnly
          variant="ghost"
          size="xs"
          icon="plus"
          label={labels.newOperation}
          onClick={() => {
            openDocument();
            onPick?.();
          }}
        />
      </div>
      {entries.map(entry => (
        <DocumentRow
          key={entry.id}
          entry={{ ...entry, title: entry.title ?? labels.untitled }}
          collection={collections?.list.find(kept => kept.id === entry.savedIn)?.name}
          current={entry.id === activeDocumentId}
          labels={labels}
          onPick={onPick}
        />
      ))}
    </div>
  );
};
