import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  ActionLink,
  Button,
  Icon,
  Menu,
  MenuSectionHead,
  Popover,
  SearchField,
  Tooltip,
} from '@graphql-hive/honeycomb-primitives';
import { useShortcutKeys } from '../../../keyboard/shortcut-keys';
import { useLabels } from '../../../labels/use-labels';
import { useAppPick, useAppValue } from '../../../state';
import { useInstanceAttr } from '../../../state/instance-id';
import { useCollections } from '../../../state/use-collections';
import type { HeaderPair, RecentRun } from '../../../store';
import { AskRow } from '../ask-row/ask-row';
import { DeleteConfirm } from '../delete-confirm/delete-confirm';
import { PickerRow } from '../picker-row/picker-row';
import { RenameField } from '../rename-field/rename-field';
import { documentOperations, firstOperationName } from './document-operations';
import type { OperationsListLabels } from './operations-list.labels';
import { operationsListStyles as styles } from './operations-list.css';

/** An operation the host keeps, such as one saved to a collection. */
export type SavedOperation = {
  id: string;
  name: string;
  query: string;
  variables?: string;
  /** Headers saved with the operation, sent over the ones for every document. */
  headers?: HeaderPair[];
  /** JSON5, sent as the request's `extensions`. */
  extensions?: string;
};

export type OperationCollection = {
  id: string;
  name: string;
  operations: readonly SavedOperation[];
  /**
   * The collection is not the person's to change, such as one that comes from a server's config.
   * It has no Rename or Delete, its operations open as copies saved nowhere, and nothing can be
   * saved into it.
   */
  readOnly?: boolean;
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
  labels.ago(Math.max(0, Math.floor((now - at) / 60_000)));

const outcome = (run: RecentRun, labels: OperationsListLabels) => {
  if (run.failed) return labels.noResponse;
  const took = run.durationMs === undefined ? undefined : labels.duration(run.durationMs);
  return [run.status, took].filter(part => part !== undefined).join(', ');
};

const OperationsListSection = ({
  title,
  kind,
  mark,
  head,
  children,
}: {
  title: string;
  /** Follows the title, such as the lock on a read-only collection. */
  mark?: ReactNode;
  /** What the section is, said at the end of its rule: "collection" or "history". */
  kind?: string;
  /** Draws the heading in place of the plain one. */
  head?: ReactNode;
  children: ReactNode;
}) => (
  <>
    {head ?? (
      <div className={styles.section}>
        <MenuSectionHead rule meta={kind}>
          {mark ? (
            <span className={styles.marked}>
              {title}
              {mark}
            </span>
          ) : (
            title
          )}
        </MenuSectionHead>
      </div>
    )}
    {children}
  </>
);

/**
 * A collection's heading. When the host offers renaming or deleting it, a button at the end of the
 * heading opens them; it stands in for the word "collection" while the heading is hovered or
 * focused. Rename turns the heading into a field, and Delete asks first, since the collection's
 * operations go with it.
 */
const CollectionHead = ({
  collection,
  labels,
}: {
  collection: OperationCollection;
  labels: OperationsListLabels;
}) => {
  const { rename, remove } = useCollections();
  const [menuOpen, setMenuOpen] = useState(false);
  const [renaming, setRenaming] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const anchor = useRef<HTMLSpanElement>(null);

  const field = (
    <RenameField
      label={labels.renameCollectionField(collection.name)}
      value={collection.name}
      onDone={name => {
        setRenaming(false);
        if (name && name !== collection.name) void rename?.(collection.id, name);
      }}
    />
  );

  return (
    <div className={styles.section}>
      <div className={menuOpen || confirming ? styles.collectionHeadActive : styles.collectionHead}>
        <MenuSectionHead rule meta={labels.collectionKind}>
          {renaming ? field : collection.name}
        </MenuSectionHead>
        {renaming ? null : (
          <span ref={anchor} className={styles.collectionMore}>
            <Menu
              align="end"
              open={menuOpen}
              onOpenChange={setMenuOpen}
              trigger={
                <Button
                  iconOnly
                  variant="ghost"
                  size="sm"
                  icon="dots-three"
                  label={labels.collectionActions(collection.name)}
                />
              }
              items={[
                rename && {
                  label: labels.renameCollection,
                  onSelect: () => setRenaming(true),
                },
                remove && {
                  label: labels.deleteCollection,
                  onSelect: () => {
                    setMenuOpen(false);
                    setConfirming(true);
                  },
                },
              ]}
            />
          </span>
        )}
        {remove ? (
          <Popover
            label={labels.deleteCollection}
            anchor={anchor}
            align="end"
            open={confirming}
            onOpenChange={setConfirming}
          >
            <DeleteConfirm
              title={labels.deleteCollectionTitle(collection.name, collection.operations.length)}
              description={labels.deleteCollectionBody}
              labels={{
                cancel: labels.deleteCollectionCancel,
                confirm: labels.deleteCollectionConfirm,
              }}
              onCancel={() => setConfirming(false)}
              onConfirm={() => {
                setConfirming(false);
                void remove(collection.id);
              }}
            />
          </Popover>
        ) : null}
      </div>
    </div>
  );
};

/**
 * The operations to hand, under a search that filters every group: the ones written in the open
 * document, then the host's collections, then the last runs. One in the document gets the caret,
 * which makes it the one Run runs; any other opens in a tab of its own. The collections are the
 * host's `data.collections.list`.
 */
export const OperationsList = ({ onPick, floating = false, labels: own }: OperationsListProps) => {
  const labels = useLabels('operationsList', own);
  const { collections: kept, permissions } = useAppValue('data');
  const collections = kept?.list;
  const collectionsReadOnly = permissions?.collectionsReadOnly === true;
  const { removeOperation } = useCollections();
  const canDelete = !collectionsReadOnly && removeOperation !== undefined;
  // The saved operation whose row is asking, and the row the focus goes to once it stops asking.
  const [asking, setAsking] = useState<string>();
  const focusNext = useRef<string>();
  const stopAsking = (focus: string | undefined) => {
    focusNext.current = focus;
    setAsking(undefined);
  };
  const takeFocus = (id: string) => (node: HTMLButtonElement | null) => {
    if (!node || focusNext.current !== id) return;
    focusNext.current = undefined;
    node.focus();
  };
  const editable = !collectionsReadOnly && (kept?.onRename ?? kept?.onDelete) !== undefined;
  const { query, revealAt, openDocument, openOperation, recentRuns, openDocuments } = useAppPick(
    'query',
    'revealAt',
    'openDocument',
    'openOperation',
    'recentRuns',
    'openDocuments',
  );
  // With the documents in a list, a new one starts from that list.
  const offersNew = openDocuments === 'tabs';
  const instanceAttr = useInstanceAttr();
  const [term, setTerm] = useState('');

  const operations = useMemo(() => documentOperations(query), [query]);
  const wanted = term.trim().toLowerCase();
  const matches = (name: string) => wanted === '' || name.toLowerCase().includes(wanted);
  const kindOf = (text: string) => documentOperations(text)[0]?.kind ?? 'query';

  const inDocument = operations.filter(operation => matches(operation.name ?? labels.untitled));
  const groups = (collections ?? [])
    .map(collection => ({
      collection,
      ...collection,
      operations: collection.operations.filter(operation => matches(operation.name)),
    }))
    .filter(collection => wanted === '' || collection.operations.length > 0);
  const runs = recentRuns
    .map(run => ({ ...run, shown: run.name ?? firstOperationName(run.query) ?? labels.untitled }))
    .filter(run => matches(run.shown));
  // The ages are in minutes, so they are read again each minute and not on every render.
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(timer);
  }, []);
  const nothing =
    wanted !== '' && inDocument.length === 0 && groups.length === 0 && runs.length === 0;

  const open = (operation: Parameters<typeof openOperation>[0]) => {
    openOperation(operation);
    onPick?.();
  };

  const openKeys = useShortcutKeys('lab.open-operation');
  const search = (variant: 'bar' | 'plain') => (
    <SearchField
      variant={variant}
      label={labels.search}
      clearLabel={labels.clearSearch}
      placeholder={labels.search}
      value={term}
      onValueChange={setTerm}
      // In the picker the list is already open, so the keys that open it say nothing.
      shortcut={floating ? undefined : openKeys}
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
                <PickerRow
                  key={operation.offset}
                  name={operation.name ?? labels.untitled}
                  detail={operation.kind}
                  onClick={() => {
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
            mark={
              collection.readOnly ? (
                <Tooltip content={labels.readOnlyCollection} side="bottom">
                  <span
                    className={styles.readOnly}
                    role="img"
                    aria-label={labels.readOnlyCollection}
                    tabIndex={0}
                  >
                    <Icon name="lock" size={12} />
                  </span>
                </Tooltip>
              ) : undefined
            }
            head={
              editable && !collection.readOnly ? (
                <CollectionHead collection={collection.collection} labels={labels} />
              ) : undefined
            }
          >
            {collection.operations.length === 0 ? (
              <div className={styles.message}>{labels.collectionEmpty}</div>
            ) : (
              collection.operations.map((operation, index) =>
                asking === operation.id ? (
                  <AskRow
                    key={operation.id}
                    question={labels.deleteOperationAsk(operation.name)}
                    onCancel={() => stopAsking(operation.id)}
                    answers={[
                      {
                        label: labels.deleteOperationCancel,
                        onClick: () => stopAsking(operation.id),
                      },
                      {
                        label: labels.deleteOperationConfirm,
                        variant: 'danger',
                        onClick: () => {
                          // The row goes once the host has deleted it, so the focus moves beside it.
                          const beside =
                            collection.operations[index + 1] ?? collection.operations[index - 1];
                          stopAsking(beside?.id);
                          void removeOperation?.({
                            collectionId: collection.id,
                            operationId: operation.id,
                          });
                        },
                      },
                    ]}
                  />
                ) : (
                  <PickerRow
                    key={operation.id}
                    ref={takeFocus(operation.id)}
                    name={operation.name}
                    detail={kindOf(operation.query)}
                    action={
                      canDelete && !collection.readOnly ? (
                        <Button
                          iconOnly
                          variant="ghost"
                          size="xs"
                          icon="trash"
                          label={labels.deleteOperation(operation.name)}
                          onClick={() => setAsking(operation.id)}
                        />
                      ) : undefined
                    }
                    onClick={() =>
                      open({
                        query: operation.query,
                        variables: operation.variables,
                        headers: operation.headers,
                        extensions: operation.extensions,
                        title: operation.name,
                        saved: collection.readOnly
                          ? undefined
                          : { collectionId: collection.id, operationId: operation.id },
                      })
                    }
                  />
                ),
              )
            )}
          </OperationsListSection>
        ))}
        {wanted === '' || runs.length > 0 ? (
          <OperationsListSection title={labels.recentRuns} kind={labels.recentRunsKind}>
            {runs.length === 0 ? (
              <div className={styles.message}>{labels.recentRunsEmpty}</div>
            ) : (
              runs.map((run, index) => (
                <PickerRow
                  key={`${run.at}-${runs.length - index}`}
                  name={run.shown}
                  detail={outcome(run, labels)}
                  end={ago(run.at, now, labels)}
                  onClick={() => open({ query: run.query, variables: run.variables })}
                />
              ))
            )}
          </OperationsListSection>
        ) : null}
      </div>
      {offersNew || collectionsReadOnly ? (
        <div className={styles.foot}>
          {offersNew ? (
            <ActionLink
              kind="inline"
              action={{ label: labels.newOperation, onClick: openDocument }}
            />
          ) : null}
          <span>{collectionsReadOnly ? labels.collectionsReadOnly : labels.newOperationNote}</span>
        </div>
      ) : null}
    </div>
  );
};
