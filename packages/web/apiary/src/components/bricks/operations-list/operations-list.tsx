import { useMemo, useState, type ReactNode } from 'react';
import { ActionLink, MenuSectionHead, SearchField } from '@graphql-hive/honeycomb-primitives';
import { useLabels } from '../../../labels/use-labels';
import { useAppStore } from '../../../state';
import { useInstanceAttr } from '../../../state/instance-id';
import type { RecentRun } from '../../../store';
import { documentOperations, firstOperationName } from './document-operations';
import type { OperationsListLabels } from './operations-list.labels';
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
  /** For a host that shows the list in something that should close once an operation is picked. */
  onPick?: () => void;
  /** The list is a floating panel's content, so the search is the panel's bar, edge to edge. */
  floating?: boolean;
  /** Strings for this placement, over the provider's. */
  labels?: Partial<OperationsListLabels>;
};

const ago = (at: number, now: number, labels: OperationsListLabels) =>
  labels.ago(Math.floor((now - at) / 60_000));

const outcome = (run: RecentRun, labels: OperationsListLabels) => {
  if (run.failed) return labels.noResponse;
  const took = run.durationMs === undefined ? undefined : labels.duration(run.durationMs);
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

const OperationsListSection = ({
  title,
  kind,
  children,
}: {
  title: string;
  /** What the section is, said at the end of its rule: "collection" or "history". */
  kind?: string;
  children: ReactNode;
}) => (
  <>
    <div className={styles.section}>
      <MenuSectionHead rule meta={kind}>
        {title}
      </MenuSectionHead>
    </div>
    {children}
  </>
);

/**
 * The operations to hand, under a search that filters every group: the ones written in the open
 * document, then the host's collections, then the last runs. One in the document gets the caret,
 * which makes it the one Run runs; any other opens in a tab of its own. The collections are the
 * host's `data.collections`.
 */
export const OperationsList = ({ onPick, floating = false, labels: own }: OperationsListProps) => {
  const labels = useLabels('operationsList', own);
  const { collections, permissions } = useAppStore.use.data();
  const collectionsReadOnly = permissions?.collectionsReadOnly === true;
  const { query, revealAt, openDocument, openOperation, recentRuns } = useAppStore.pick(
    'query',
    'revealAt',
    'openDocument',
    'openOperation',
    'recentRuns',
  );
  const instanceAttr = useInstanceAttr();
  const [term, setTerm] = useState('');

  const operations = useMemo(() => documentOperations(query), [query]);
  const wanted = term.trim().toLowerCase();
  const matches = (name: string) => wanted === '' || name.toLowerCase().includes(wanted);
  const kindOf = (text: string) => documentOperations(text)[0]?.kind ?? 'query';

  const inDocument = operations.filter(operation => matches(operation.name ?? labels.untitled));
  const groups = (collections ?? [])
    .map(collection => ({
      ...collection,
      operations: collection.operations.filter(operation => matches(operation.name)),
    }))
    .filter(collection => wanted === '' || collection.operations.length > 0);
  const runs = recentRuns
    .map(run => ({ ...run, shown: run.name ?? firstOperationName(run.query) ?? labels.untitled }))
    .filter(run => matches(run.shown));
  const now = Date.now();
  const nothing =
    wanted !== '' && inDocument.length === 0 && groups.length === 0 && runs.length === 0;

  const open = (operation: Parameters<typeof openOperation>[0]) => {
    openOperation(operation);
    onPick?.();
  };

  const search = (variant: 'bar' | 'plain') => (
    <SearchField
      variant={variant}
      label={labels.search}
      clearLabel={labels.clearSearch}
      placeholder={labels.search}
      value={term}
      onValueChange={setTerm}
    />
  );

  return (
    <div {...instanceAttr} className={styles.container}>
      {floating ? search('bar') : <div className={styles.search}>{search('plain')}</div>}
      <div className={styles.groups}>
        {nothing ? <div className={styles.message}>{labels.noMatch}</div> : null}
        {wanted === '' || inDocument.length > 0 ? (
          <OperationsListSection title={labels.inDocument}>
            {inDocument.length === 0 ? (
              <div className={styles.message}>{labels.inDocumentEmpty}</div>
            ) : (
              inDocument.map(operation => (
                <OperationsListItem
                  key={operation.offset}
                  name={operation.name ?? labels.untitled}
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
          <OperationsListSection title={labels.collections}>
            <div className={styles.message}>{labels.collectionsEmpty}</div>
          </OperationsListSection>
        ) : null}
        {groups.map(collection => (
          <OperationsListSection
            key={collection.id}
            title={collection.name}
            kind={labels.collectionKind}
          >
            {collection.operations.length === 0 ? (
              <div className={styles.message}>{labels.collectionEmpty}</div>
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
          <OperationsListSection title={labels.recentRuns} kind={labels.recentRunsKind}>
            {runs.length === 0 ? (
              <div className={styles.message}>{labels.recentRunsEmpty}</div>
            ) : (
              runs.map((run, index) => (
                <OperationsListItem
                  key={`${run.at}-${runs.length - index}`}
                  name={run.shown}
                  detail={outcome(run, labels)}
                  end={ago(run.at, now, labels)}
                  onOpen={() => open({ query: run.query, variables: run.variables })}
                />
              ))
            )}
          </OperationsListSection>
        ) : null}
      </div>
      <div className={styles.foot}>
        <ActionLink kind="inline" action={{ label: labels.newOperation, onClick: openDocument }} />
        <span>{collectionsReadOnly ? labels.collectionsReadOnly : labels.newOperationNote}</span>
      </div>
    </div>
  );
};
