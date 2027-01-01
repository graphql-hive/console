import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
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
import { sentOperation } from '../../../store/execution/active-operation';
import { curlOfRun } from '../../../store/execution/curl-command';
import { isMock } from '../../../store/execution/is-mock';
import { missingVariable } from '../../../store/execution/missing-variable';
import { operationKind } from '../../../store/execution/operation-kind';
import { DeleteConfirm } from '../../bricks/delete-confirm/delete-confirm';
import { composeExtension } from '../../bricks/editor/codemirror/compose';
import type { ComposeTarget } from '../../bricks/editor/codemirror/compose-marks';
import { Editor } from '../../bricks/editor/editor';
import { useEditorActions } from '../../bricks/editor/editor-actions-context';
import { editorActions } from '../../bricks/editor/format';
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

/** What Lab says where it would list the schema's fields and there is no schema, in the host's words. */
export type LabNoSchema = { title: string; body: string; link?: LinkAction };

/** A chip in the document's row, which opens what the operation is sent with. */
export type LabDocumentSection = 'variables' | 'headers' | 'extensions';

export type DocumentPaneProps = {
  /**
   * The Inline fields view: every picked field gets a ticked box, and the fields a selection leaves out
   * are listed under it with empty boxes, so an operation can be built by ticking. Needs a schema.
   */
  compose?: boolean;
  /** Inline fields: what to say when there is no schema, in the host's words. */
  noSchema?: LabNoSchema;
  /**
   * The chips shown, all of them when left out. What a hidden one holds is still sent, such as the
   * provider's headers.
   */
  sections?: readonly LabDocumentSection[];
  /** Strings for this placement, over the provider's. */
  labels?: Partial<DocumentPaneLabels>;
};

/**
 * The operation document: a row of controls (Variables, Headers, Extensions, More and Run) over the
 * editor. A new document is saved from More, under Save to collection; a saved one gets Save before
 * Run. Variables, headers and extensions open from their chips, which show how many are set. Save,
 * the note under the controls and what Inline fields says about each field come from the host's `data`.
 */
export const DocumentPane = ({
  compose = false,
  noSchema,
  sections,
  labels: own,
}: DocumentPaneProps) => {
  const actions = useEditorActions(editorActions);
  const shows = (section: LabDocumentSection) => !sections || sections.includes(section);
  const labels = useLabels('documentPane', own);
  const data = useAppValue('data');
  const { permissions, annotations, tags } = data;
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
    cursor,
    pendingSelection,
    selectionApplied,
    setQuery,
    setOperationName,
    setCursor,
    toggleField,
    execute,
    cancel,
    status,
    mock,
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
    'cursor',
    'pendingSelection',
    'selectionApplied',
    'setQuery',
    'setOperationName',
    'setCursor',
    'toggleField',
    'execute',
    'cancel',
    'status',
    'mock',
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
    () => operationVariables({ query, operationName, cursor, schema: schema ?? undefined }),
    [query, operationName, cursor, schema],
  );
  const parsed = useMemo(() => parseVariables(variables), [variables]);
  const parsedExtensions = useMemo(() => parseExtensions(documentExtensions), [documentExtensions]);
  const [variablesOpen, setVariablesOpen] = useState(false);
  const [focusVariable, setFocusVariable] = useState<{ name: string; nonce: number }>();

  // A required variable with no value would only come back as an error, so Run opens Variables on
  // its input in place of sending the operation. Without the Variables chip it is sent.
  const run = () => {
    const missing =
      declared.ok && shows('variables')
        ? missingVariable(declared.variables, variables)
        : undefined;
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

  // When the full row doesn't fit, Run drops the operation's name and its keys, so the row stays on one line.
  const container = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const [narrow, setNarrow] = useState(false);
  const fullWidth = useRef(0);
  useEffect(() => {
    const element = container.current;
    if (!element || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(([entry]) => {
      if (entry) setWidth(entry.contentRect.width);
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  // A new operation name or set of controls measures the full row again.
  useLayoutEffect(() => setNarrow(false), [operationName, composing]);
  // Runs after every render on purpose: any change to the row can change what fits.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useLayoutEffect(() => {
    const row = container.current?.firstElementChild;
    if (!(row instanceof HTMLElement) || width === 0) return;
    if (narrow) {
      if (row.clientWidth >= fullWidth.current) setNarrow(false);
      return;
    }
    const style = getComputedStyle(row);
    const items = [...row.children].map(child => child.getBoundingClientRect().width);
    fullWidth.current =
      items.reduce((sum, item) => sum + item, 0) +
      (parseFloat(style.columnGap) || 0) * (items.length - 1) +
      (parseFloat(style.paddingInlineStart) || 0) +
      (parseFloat(style.paddingInlineEnd) || 0);
    if (fullWidth.current > row.clientWidth) setNarrow(true);
  });

  const variableCount = parsed.ok ? Object.keys(parsed.value ?? {}).length : 0;
  const extensionCount = parsedExtensions.ok ? Object.keys(parsedExtensions.value ?? {}).length : 0;
  const running = status === 'fetching' || status === 'streaming';
  const mutation = useMemo(
    () => operationKind(query, operationName, cursor) === 'mutation',
    [query, operationName, cursor],
  );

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
        ...sentOperation({ query, operationName, cursor }),
        variables,
        extensions: documentExtensions,
        environment,
      }),
      labels.copiedCurl,
    );

  return (
    <div {...instanceAttr} ref={container} className={documentPaneStyles.container}>
      <PaneHead kind="documentControls">
        {shows('variables') ? (
          <div className={documentPaneStyles.fixed}>
            <FilterChip
              surface="inset"
              chip={{
                name: labels.variables,
                icon: 'brackets-curly',
                value: variableCount,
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
        ) : null}
        {shows('headers') ? (
          <div className={documentPaneStyles.fixed}>
            <FilterChip
              surface="inset"
              chip={{
                name: labels.headers,
                icon: 'list-dashes',
                value: Object.keys(headers).length,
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
        ) : null}
        {shows('extensions') ? (
          <div className={documentPaneStyles.fixed}>
            <FilterChip
              surface="inset"
              chip={{
                name: labels.extensions,
                icon: 'puzzle-piece',
                value: extensionCount,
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
        ) : null}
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
              <DeleteConfirm
                title={labels.deleteConfirmTitle(documentName, savedInName)}
                description={labels.deleteConfirmBody}
                labels={{ cancel: labels.deleteConfirmCancel, confirm: labels.deleteConfirm }}
                onCancel={() => setConfirmingDelete(false)}
                onConfirm={() => {
                  setConfirmingDelete(false);
                  void removeOperation(savedOperation);
                }}
              />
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
      {/* A mock run sends nothing, so it changes nothing. */}
      {mutation && !isMock({ mock, data }) ? <PaneNote>{labels.mutationWarning}</PaneNote> : null}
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
            actions={actions}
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
