import { useEffect, useMemo, useRef, useState } from 'react';
import { Prec } from '@codemirror/state';
import { keymap } from '@codemirror/view';
import {
  ActionLink,
  Button,
  FilterChip,
  Menu,
  Popover,
  SegmentedControl,
  Toggle,
  type LinkAction,
} from '@graphql-hive/honeycomb-primitives';
import { useLatest } from '@graphql-hive/honeycomb-primitives/hooks/use-latest';
import { formatToken, spokenCombo } from '../../../keyboard/format';
import { isApplePlatform } from '../../../keyboard/platform';
import { SHORTCUTS } from '../../../keyboard/shortcuts';
import { useShortcut } from '../../../keyboard/use-shortcut';
import { useLabels } from '../../../labels/use-labels';
import { operationOptions, type OperationKind } from '../../../shared/operation-kinds';
import { useAppPick, useAppValue } from '../../../state';
import { useInstanceAttr } from '../../../state/instance-id';
import { useCollections } from '../../../state/use-collections';
import {
  isUnsaved,
  LOCAL_ENDPOINT,
  parseExtensions,
  parseVariables,
  sentHeaders,
} from '../../../store';
import { curlOfRun } from '../../../store/execution/curl-command';
import { missingVariable } from '../../../store/execution/missing-variable';
import { composeExtension } from '../../bricks/editor/codemirror/compose';
import type { ComposeTarget } from '../../bricks/editor/codemirror/compose-marks';
import { Editor } from '../../bricks/editor/editor';
import { useOperationExtensions } from '../../bricks/editor/hooks/use-operation-extensions';
import { ExtensionsEditor } from '../../bricks/extensions-editor/extensions-editor';
import { FieldSearch } from '../../bricks/field-search/field-search';
import { HeadersEditor } from '../../bricks/headers-editor/headers-editor';
import { firstOperationName } from '../../bricks/operations-list/document-operations';
import { PaneHead, PaneMessage, PaneNote } from '../../bricks/pane/pane';
import { RunButton } from '../../bricks/runner/run-button';
import { SkeletonBars, type SkeletonBar } from '../../bricks/skeleton-bars/skeleton-bars';
import { isNested, operationVariables } from '../../bricks/variables-form/variable-fields';
import { VariablesForm } from '../../bricks/variables-form/variables-form';
import { useCopy } from '../copy-text';
import type { DocumentPaneLabels } from './document-pane.labels';
import { Panel } from './panel';
import { SaveControl, SaveForm, type SaveTarget } from './save-control';
import { documentPaneStyles } from './document-pane.css';

const NARROW_PX = 480;

// Three groups of three lines, each a step further in, on the editor's rows.
const SKELETON_BARS: readonly SkeletonBar[] = [
  { width: '7.5rem' },
  { width: '10.8125rem', indent: '1.125rem' },
  { width: '14.125rem', indent: '2.25rem' },
  { width: '17.4375rem' },
  { width: '10.75rem', indent: '1.125rem' },
  { width: '14.0625rem', indent: '2.25rem' },
  { width: '17.375rem' },
  { width: '10.6875rem', indent: '1.125rem' },
  { width: '14rem', indent: '2.25rem' },
];

const PREVIEW_ROWS = 6;

const PreviewRow = ({ name, value }: { name: string; value?: string }) => (
  <span className={documentPaneStyles.previewRow}>
    <span>{name}</span>
    {value === undefined ? null : <span className={documentPaneStyles.previewValue}>{value}</span>}
  </span>
);

// What a closed chip holds, as rows for its tooltip. Nothing when it holds nothing.
const preview = (rows: string[][], labels: DocumentPaneLabels) =>
  rows.length === 0 ? undefined : (
    <span className={documentPaneStyles.preview}>
      {rows.slice(0, PREVIEW_ROWS).map(([name, value]) => (
        <PreviewRow key={name} name={name ?? ''} value={value} />
      ))}
      {rows.length > PREVIEW_ROWS ? (
        <span>{labels.previewMore(rows.length - PREVIEW_ROWS)}</span>
      ) : null}
    </span>
  );

export type DocumentPaneProps = {
  /**
   * The Compose view: every picked field gets a ticked box, and the fields a selection leaves out
   * are listed under it with empty boxes, so an operation can be built by ticking. Needs a schema.
   */
  compose?: boolean;
  /** Compose: what to say when there is no schema, in the host's words. */
  noSchema?: { title: string; body: string; link?: LinkAction };
  /** Strings for this placement, over the provider's. */
  labels?: Partial<DocumentPaneLabels>;
};

/**
 * The operation document: a row of controls (Variables, Headers, Extensions, More and Run) over the
 * editor. A new document is saved from More, under Save to collection; a saved one gets Save before
 * Run. Variables, headers and extensions open from their chips, which show how many are set. Save,
 * the note under the controls and what Compose says about each field come from the host's `data`.
 */
export const DocumentPane = ({ compose = false, noSchema, labels: own }: DocumentPaneProps) => {
  const labels = useLabels('documentPane', own);
  const { permissions, annotations, tags } = useAppValue('data');
  const { collections, save, create, removeOperation } = useCollections();
  const note = permissions?.note;
  const {
    schema,
    schemaStatus,
    activeDocumentId: documentId,
    query,
    variables,
    headers: documentHeaders,
    extensions: documentExtensions,
    savedCopy,
    providedHeaders,
    providedHeadersOff,
    customHeaders,
    endpoint,
    environment,
    operationName,
    pendingSelection,
    selectionApplied,
    setQuery,
    setOperationName,
    setCursor,
    toggleField,
    execute,
    cancel,
    status,
  } = useAppPick(
    'schema',
    'schemaStatus',
    'activeDocumentId',
    'query',
    'variables',
    'headers',
    'extensions',
    'savedCopy',
    'providedHeaders',
    'providedHeadersOff',
    'customHeaders',
    'endpoint',
    'environment',
    'operationName',
    'pendingSelection',
    'selectionApplied',
    'setQuery',
    'setOperationName',
    'setCursor',
    'toggleField',
    'execute',
    'cancel',
    'status',
  );
  const headers = sentHeaders(
    { providedHeaders, providedHeadersOff, customHeaders },
    documentHeaders,
  );
  const documentTitle = useAppValue('documents').find(
    document => document.id === documentId,
  )?.title;

  const instanceAttr = useInstanceAttr();
  const operation = useOperationExtensions({
    onActiveOperationChange: setOperationName,
    onSelectionChange: setCursor,
    pendingSelection,
    onSelectionApplied: selectionApplied,
  });

  const declared = useMemo(
    () => operationVariables({ query, operationName, schema: schema ?? undefined }),
    [query, operationName, schema],
  );
  const parsed = useMemo(() => parseVariables(variables), [variables]);
  const parsedExtensions = useMemo(() => parseExtensions(documentExtensions), [documentExtensions]);
  const [variablesOpen, setVariablesOpen] = useState(false);
  const [focusVariable, setFocusVariable] = useState<{ name: string; nonce: number }>();

  // A required variable with no value would only come back as an error, so Run opens Variables on
  // its input in place of sending the operation.
  const run = () => {
    const missing = declared.ok ? missingVariable(declared.variables, variables) : undefined;
    if (missing !== undefined) {
      setFocusVariable(previous => ({ name: missing, nonce: (previous?.nonce ?? 0) + 1 }));
      setVariablesOpen(true);
      return;
    }
    void execute();
  };
  const latestRun = useLatest(run);

  // The editor's own keymap takes Mod-Enter for a new line, so the run key is bound ahead of it.
  // Outside the editor the shortcut bus handles it.
  // eslint-disable-next-line react/hook-use-state
  const [runKey] = useState(() =>
    Prec.highest(
      keymap.of([
        {
          key: 'Mod-Enter',
          run: () => {
            latestRun.current();
            return true;
          },
        },
      ]),
    ),
  );

  const [unusedFields, setUnusedFields] = useState(true);
  const [emptyRoot, setEmptyRoot] = useState<OperationKind>('query');
  const latestToggle = useLatest(toggleField);
  const composing = compose && schema !== null && schema !== undefined;
  const composed = useMemo(
    () =>
      composing
        ? composeExtension({
            schema,
            unusedFields,
            emptyRoot,
            fields: { annotations, tags },
            onToggle: (target: ComposeTarget) => latestToggle.current(target),
          })
        : [],
    [composing, schema, unusedFields, emptyRoot, annotations, tags, latestToggle],
  );
  const extensions = useMemo(() => [operation, runKey, composed], [operation, runKey, composed]);

  // A variable with lists or objects inside it indents, so its form gets a wider panel.
  const nestedVariables =
    declared.ok && declared.variables.some(variable => isNested(variable.shape));

  const rootOptions = operationOptions(
    {
      query: schema?.getQueryType(),
      mutation: schema?.getMutationType(),
      subscription: schema?.getSubscriptionType(),
    },
    labels,
  );
  useShortcut('document.run', run);

  const keyLabels = useLabels('shortcuts');
  // eslint-disable-next-line react/hook-use-state
  const [mac] = useState(isApplePlatform);
  const runKeys = SHORTCUTS['document.run'].combo.map(token => formatToken(token, mac, keyLabels));

  // In a narrow pane the run button drops the operation's name and its keys, so the row still fits.
  const container = useRef<HTMLDivElement>(null);
  const [narrow, setNarrow] = useState(false);
  useEffect(() => {
    const element = container.current;
    if (!element || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(([entry]) => {
      if (entry) setNarrow(entry.contentRect.width < NARROW_PX);
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const variableCount = parsed.ok ? Object.keys(parsed.value ?? {}).length : 0;
  const extensionEntries = Object.entries(
    parsedExtensions.ok ? (parsedExtensions.value ?? {}) : {},
  );
  const running = status === 'fetching' || status === 'streaming';

  const local = endpoint === LOCAL_ENDPOINT;
  const documentName = documentTitle ?? firstOperationName(query) ?? '';
  // In a narrow pane a saved document's Save moves into More, so Run keeps its room.
  const savedIn = savedCopy?.collectionId;
  const changed = isUnsaved({
    query,
    variables,
    headers: documentHeaders,
    extensions: documentExtensions,
    savedCopy,
  });
  const saveInMore = save !== undefined && savedIn !== undefined && narrow;
  const [moreOpen, setMoreOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const saveTo = (to: SaveTarget) => {
    if (documentId === undefined || !save) return;
    setSaving(true);
    const into = async () =>
      'collectionId' in to ? to.collectionId : await create?.(to.newCollection);
    void into()
      .then(collectionId =>
        collectionId === undefined ? false : save(documentId, { name: to.name, collectionId }),
      )
      .finally(() => setSaving(false));
  };
  // Delete asks first, in a popover under More (S48).
  const moreAnchor = useRef<HTMLSpanElement>(null);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const savedOperation =
    savedCopy?.operationId === undefined
      ? undefined
      : { collectionId: savedCopy.collectionId, operationId: savedCopy.operationId };
  const savedInName = collections?.list.find(entry => entry.id === savedIn)?.name ?? '';
  const copy = useCopy();
  const copyCurl = () =>
    copy(
      curlOfRun({
        endpoint,
        headers,
        query,
        variables,
        extensions: documentExtensions,
        operationName,
        environment,
      }),
      labels.copiedCurl,
    );

  return (
    <div {...instanceAttr} ref={container} className={documentPaneStyles.container}>
      <PaneHead kind="documentControls">
        <div className={documentPaneStyles.fixed}>
          <FilterChip
            surface="inset"
            chip={{
              name: labels.variables,
              icon: 'brackets-curly',
              value: variableCount,
              preview: preview(
                Object.entries(parsed.ok ? (parsed.value ?? {}) : {}).map(([name, value]) => [
                  '$' + name,
                  JSON.stringify(value),
                ]),
                labels,
              ),
              panel: {
                kind: 'menu',
                open: variablesOpen,
                // A request to focus a variable ends with the panel, so opening it again does not repeat it.
                onOpenChange: open => {
                  setVariablesOpen(open);
                  if (!open) setFocusVariable(undefined);
                },
                content: (
                  <Panel onRun={run} runKeys={runKeys} wide={nestedVariables} labels={labels}>
                    <VariablesForm focus={focusVariable} />
                  </Panel>
                ),
              },
            }}
          />
        </div>
        <div className={documentPaneStyles.fixed}>
          <FilterChip
            surface="inset"
            chip={{
              name: labels.headers,
              icon: 'list-dashes',
              value: Object.keys(headers).length,
              // Names only: a header's value is often a secret.
              preview: preview(
                Object.keys(headers).map(name => [name]),
                labels,
              ),
              panel: {
                kind: 'menu',
                content: (
                  <Panel onRun={run} runKeys={runKeys} labels={labels}>
                    <HeadersEditor />
                  </Panel>
                ),
              },
            }}
          />
        </div>
        <div className={documentPaneStyles.fixed}>
          <FilterChip
            surface="inset"
            chip={{
              name: labels.extensions,
              icon: 'puzzle-piece',
              value: extensionEntries.length,
              preview: preview(
                extensionEntries.map(([name, value]) => [name, JSON.stringify(value)]),
                labels,
              ),
              panel: {
                kind: 'menu',
                content: (
                  <Panel onRun={run} runKeys={runKeys} wide labels={labels}>
                    <ExtensionsEditor />
                  </Panel>
                ),
              },
            }}
          />
        </div>
        {composing ? (
          <div className={documentPaneStyles.fixed}>
            <FieldSearch />
          </div>
        ) : null}
        {composing ? (
          <label className={documentPaneStyles.unusedFields}>
            <Toggle checked={unusedFields} onCheckedChange={setUnusedFields} />
            {labels.unusedFields}
          </label>
        ) : null}
        <div className={documentPaneStyles.actions}>
          <span ref={moreAnchor} className={documentPaneStyles.fixed}>
            <Menu
              align="end"
              open={moreOpen}
              onOpenChange={setMoreOpen}
              trigger={
                <Button iconOnly variant="ghost" size="sm" icon="dots-three" label={labels.more} />
              }
              items={[
                saveInMore && {
                  label: labels.save,
                  disabled: !changed,
                  onSelect: () => saveTo({ name: documentName, collectionId: savedIn }),
                },
                collections !== undefined &&
                  save !== undefined &&
                  savedIn === undefined && {
                    type: 'panel',
                    label: labels.saveToCollection,
                    disabled: saving,
                    content: (
                      <SaveForm
                        collections={collections}
                        canCreate={create !== undefined}
                        name={documentName}
                        onSave={to => {
                          setMoreOpen(false);
                          saveTo(to);
                        }}
                        onCancel={() => setMoreOpen(false)}
                        labels={labels}
                      />
                    ),
                  },
                {
                  label: labels.copyCurl,
                  // The in-process endpoint is not an address curl could reach.
                  subtitle: local ? labels.copyCurlNeedsEndpoint : undefined,
                  disabled: local,
                  onSelect: copyCurl,
                },
                removeOperation !== undefined &&
                  savedOperation !== undefined && {
                    label: labels.deleteOperation,
                    onSelect: () => {
                      setMoreOpen(false);
                      setConfirmingDelete(true);
                    },
                  },
              ]}
            />
          </span>
          {removeOperation && savedOperation ? (
            <Popover
              label={labels.deleteOperation}
              anchor={moreAnchor}
              align="end"
              open={confirmingDelete}
              onOpenChange={setConfirmingDelete}
            >
              <div className={documentPaneStyles.confirm}>
                <div className={documentPaneStyles.confirmTitle}>
                  {labels.deleteConfirmTitle(documentName, savedInName)}
                </div>
                <div className={documentPaneStyles.confirmBody}>{labels.deleteConfirmBody}</div>
                <div className={documentPaneStyles.confirmActions}>
                  <Button variant="secondary" size="sm" onClick={() => setConfirmingDelete(false)}>
                    {labels.deleteConfirmCancel}
                  </Button>
                  <Button
                    variant="danger"
                    size="sm"
                    onClick={() => {
                      setConfirmingDelete(false);
                      void removeOperation(savedOperation);
                    }}
                  >
                    {labels.deleteConfirm}
                  </Button>
                </div>
              </div>
            </Popover>
          ) : null}
          {save && savedIn !== undefined && !saveInMore ? (
            <SaveControl
              disabled={!changed || saving}
              onSave={() => saveTo({ name: documentName, collectionId: savedIn })}
              labels={labels}
            />
          ) : null}
          <RunButton
            running={running}
            onRun={run}
            onStop={cancel}
            label={operationName && !narrow ? labels.runOperation(operationName) : labels.run}
            stopLabel={labels.stop}
            aria-label={operationName ? labels.runOperation(operationName) : undefined}
            shortcut={narrow ? undefined : runKeys}
          />
        </div>
      </PaneHead>
      {note ? <PaneNote>{note}</PaneNote> : null}
      {composing && query.trim() === '' && rootOptions.length > 1 ? (
        <PaneHead kind="operationType">
          <SegmentedControl
            size="sm"
            aria-label={labels.operationType}
            options={rootOptions}
            value={emptyRoot}
            onValueChange={value => setEmptyRoot(value as OperationKind)}
          />
        </PaneHead>
      ) : null}
      {compose && !composing ? (
        schemaStatus === 'connecting' ? (
          <SkeletonBars label={labels.loadingSchema} bars={SKELETON_BARS} look="code" />
        ) : (
          <PaneMessage
            title={noSchema?.title ?? labels.noSchemaTitle}
            body={noSchema?.body ?? labels.noSchemaBody}
            action={
              noSchema?.link ? <ActionLink kind="external" action={noSchema.link} /> : undefined
            }
          />
        )
      ) : (
        <div className={documentPaneStyles.editor}>
          {/* A new editor per document, so undo never reaches into another document's text. */}
          <Editor
            key={documentId}
            language="graphql"
            schema={schema}
            value={query}
            onChange={setQuery}
            label={labels.editorLabel}
            description={
              composing
                ? `${labels.editorLeave} ${labels.editorFindField(
                    spokenCombo(SHORTCUTS['document.find-field'].combo, mac, keyLabels),
                  )}`
                : labels.editorLeave
            }
            extensions={extensions}
          />
        </div>
      )}
    </div>
  );
};
