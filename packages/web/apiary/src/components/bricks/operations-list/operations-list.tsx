import { useMemo, useState, type ClipboardEvent, type ReactNode } from 'react';
import { ActionLink, SearchField } from '@graphql-hive/honeycomb-primitives';
import { useAppStore } from '../../../state';
import { useInstanceAttr } from '../../../state/instance-id';
import type { RecentRun } from '../../../store';
import { documentOperations, firstOperationName } from './document-operations';
import { operationsListStyles as styles } from './operations-list.css';

/** An operation the host keeps, such as one saved to a collection. */
export type SavedOperation = {
  id: string;
  name: string;
  query: string;
  variables?: string;
};

export type OperationCollection = {
  id: string;
  name: string;
  operations: readonly SavedOperation[];
};

export type OperationsListProps = {
  /**
   * The host's collections, each a group under the open document's operations. Leave it out for a
   * host that has none; pass an empty list for one that has none yet.
   */
  collections?: readonly OperationCollection[];
  /** Says at the foot that collections cannot be changed, for a role that can only open them. */
  collectionsReadOnly?: boolean;
  /** For a host that shows the list in something that should close once an operation is picked. */
  onPick?: () => void;
};

const ago = (at: number, now: number) => {
  const minutes = Math.floor((now - at) / 60_000);
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  return hours < 24 ? `${hours} hr ago` : `${Math.floor(hours / 24)} d ago`;
};

const outcome = (run: RecentRun) => {
  if (run.failed) return 'no response';
  const took =
    run.durationMs === undefined
      ? undefined
      : run.durationMs < 1000
        ? `${run.durationMs} ms`
        : `${(run.durationMs / 1000).toFixed(1)} s`;
  return [run.status, took].filter(part => part !== undefined).join(', ');
};

const OperationsListItem = ({
  name,
  detail,
  end,
  onOpen,
}: {
  name: string;
  detail: string;
  end?: string;
  onOpen: () => void;
}) => (
  <button type="button" className={styles.row} onClick={onOpen}>
    <span className={styles.name}>{name}</span>
    <span className={styles.kind}>{detail}</span>
    {end ? <span className={styles.end}>{end}</span> : null}
  </button>
);

const OperationsListSection = ({ title, children }: { title: string; children: ReactNode }) => (
  <>
    <div className={styles.section}>{title}</div>
    {children}
  </>
);

/**
 * The operations to hand, under a search that filters every group: the ones written in the open
 * document, then the host's collections, then the last runs. One in the document gets the caret,
 * which makes it the one Run runs; any other opens in a tab of its own.
 */
export const OperationsList = ({
  collections,
  collectionsReadOnly,
  onPick,
}: OperationsListProps) => {
  const query = useAppStore.use.query();
  const revealAt = useAppStore.use.revealAt();
  const openDocument = useAppStore.use.openDocument();
  const openOperation = useAppStore.use.openOperation();
  const recentRuns = useAppStore.use.recentRuns();
  const instanceAttr = useInstanceAttr();
  const [term, setTerm] = useState('');

  const operations = useMemo(() => documentOperations(query), [query]);
  const wanted = term.trim().toLowerCase();
  const matches = (name: string) => wanted === '' || name.toLowerCase().includes(wanted);
  const kindOf = (text: string) => documentOperations(text)[0]?.kind ?? 'query';

  const inDocument = operations.filter(operation => matches(operation.name ?? 'untitled'));
  const groups = (collections ?? [])
    .map(collection => ({
      ...collection,
      operations: collection.operations.filter(operation => matches(operation.name)),
    }))
    .filter(collection => wanted === '' || collection.operations.length > 0);
  const runs = recentRuns
    .map(run => ({ ...run, shown: run.name ?? firstOperationName(run.query) ?? 'Untitled' }))
    .filter(run => matches(run.shown));
  const now = Date.now();
  const nothing =
    wanted !== '' && inDocument.length === 0 && groups.length === 0 && runs.length === 0;

  const open = (operation: Parameters<typeof openOperation>[0]) => {
    openOperation(operation);
    onPick?.();
  };

  // An operation pasted on the panel, not into a field, opens in a tab of its own.
  const paste = (event: ClipboardEvent) => {
    if (event.target instanceof HTMLInputElement) return;
    const text = event.clipboardData.getData('text/plain');
    if (documentOperations(text).length === 0) return;
    event.preventDefault();
    open({ query: text });
  };

  return (
    <div {...instanceAttr} className={styles.container} onPaste={paste}>
      <div className={styles.search}>
        <SearchField
          variant="plain"
          label="Find an operation"
          clearLabel="Clear"
          placeholder="Find an operation"
          value={term}
          onValueChange={setTerm}
        />
      </div>
      <div className={styles.groups}>
        {nothing ? <div className={styles.message}>No operation matches.</div> : null}
        {wanted === '' || inDocument.length > 0 ? (
          <OperationsListSection title="In this document">
            {inDocument.length === 0 ? (
              <div className={styles.message}>No operations yet. Write one in the editor.</div>
            ) : (
              inDocument.map(operation => (
                <OperationsListItem
                  key={operation.offset}
                  name={operation.name ?? 'Untitled'}
                  detail={operation.kind}
                  onOpen={() => {
                    revealAt(operation.offset);
                    onPick?.();
                  }}
                />
              ))
            )}
          </OperationsListSection>
        ) : null}
        {collections?.length === 0 && wanted === '' ? (
          <OperationsListSection title="Collections">
            <div className={styles.message}>
              No collections yet. Save an operation to start one.
            </div>
          </OperationsListSection>
        ) : null}
        {groups.map(collection => (
          <OperationsListSection key={collection.id} title={collection.name}>
            {collection.operations.length === 0 ? (
              <div className={styles.message}>Nothing saved here yet.</div>
            ) : (
              collection.operations.map(operation => (
                <OperationsListItem
                  key={operation.id}
                  name={operation.name}
                  detail={kindOf(operation.query)}
                  onOpen={() =>
                    open({
                      query: operation.query,
                      variables: operation.variables,
                      title: operation.name,
                      saved: { collectionId: collection.id, operationId: operation.id },
                    })
                  }
                />
              ))
            )}
          </OperationsListSection>
        ))}
        {wanted === '' || runs.length > 0 ? (
          <OperationsListSection title="Recent runs">
            {runs.length === 0 ? (
              <div className={styles.message}>Nothing has run here yet.</div>
            ) : (
              runs.map((run, index) => (
                <OperationsListItem
                  key={`${run.at}-${runs.length - index}`}
                  name={run.shown}
                  detail={outcome(run)}
                  end={ago(run.at, now)}
                  onOpen={() => open({ query: run.query, variables: run.variables })}
                />
              ))
            )}
          </OperationsListSection>
        ) : null}
      </div>
      <div className={styles.foot}>
        <ActionLink kind="inline" action={{ label: 'New operation', onClick: openDocument }} />
        <span>
          {collectionsReadOnly
            ? 'Collections are read only for your role.'
            : 'Paste an operation to open it in a new tab.'}
        </span>
      </div>
    </div>
  );
};
