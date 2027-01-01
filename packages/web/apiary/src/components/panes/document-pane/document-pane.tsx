import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Prec } from '@codemirror/state';
import { keymap } from '@codemirror/view';
import {
  ActionLink,
  Button,
  FilterChip,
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
import { scope } from '../../../theme/scope';
import { useOpenDocumentEntries } from '../../bricks/document-group/use-open-document-entries';
import { DocumentsList } from '../../bricks/documents-list/documents-list';
import { composeExtension } from '../../bricks/editor/codemirror/compose';
import type { ComposeTarget } from '../../bricks/editor/codemirror/compose-marks';
import { Editor } from '../../bricks/editor/editor';
import { useEditorActions } from '../../bricks/editor/editor-actions-context';
import { editorActions } from '../../bricks/editor/format';
import { useOperationExtensions } from '../../bricks/editor/hooks/use-operation-extensions';
import { FieldSearch } from '../../bricks/field-search/field-search';
import { firstOperationName } from '../../bricks/operations-list/document-operations';
import { OperationsList } from '../../bricks/operations-list/operations-list';
import { PaneHead, PaneMessage, PaneNote } from '../../bricks/pane/pane';
import { RunButton } from '../../bricks/runner/run-button';
import { SkeletonBars, type SkeletonBar } from '../../bricks/skeleton-bars/skeleton-bars';
import { isNested, operationVariables } from '../../bricks/variables-form/variable-fields';
import { useCopy } from '../copy-text';
import type { DocumentPaneLabels } from './document-pane.labels';
import { DocumentSections } from './document-sections';
import { SaveControl, type SaveTarget } from './save-control';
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
  /**
   * Adds the chip that opens the list of open documents, first in the row, with its open state.
   * DocumentGroup passes it when the documents are shown as a list and not as tabs.
   */
  documents?: { open: boolean; onOpenChange: (open: boolean) => void };
  /** Strings for this placement, over the provider's. */
  labels?: Partial<DocumentPaneLabels>;
};

/**
 * The operation document: Run over the editor, and at the editor's foot the Variables, Headers and
 * Extensions chips on one side and Prettify, Copy, Copy as cURL and Save on the other. The chips
 * show how many are set. Save, the note under the controls and what Inline fields says about each
 * field come from the host's `data`.
 */
export const DocumentPane = ({
  compose = false,
  noSchema,
  sections,
  documents,
  labels: own,
}: DocumentPaneProps) => {
  const actions = useEditorActions(editorActions);
  const shows = (section: LabDocumentSection) => !sections || sections.includes(section);
  const labels = useLabels('documentPane', own);
  const groupLabels = useLabels('documentGroup');
  const data = useAppValue('data');
  const { permissions, annotations, tags } = data;
  const { collections, save, create } = useCollections();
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
  const savedIn = savedCopy?.collectionId;
  const changed = isUnsaved({
    query,
    variables,
    headers: documentHeaders,
    extensions: documentExtensions,
    savedCopy,
  });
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
  const others = useOpenDocumentEntries(save !== undefined);
  const othersUnsaved = others.some(entry => entry.id !== documentId && entry.unsaved);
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

  const shownSections = (['variables', 'headers', 'extensions'] as const).filter(shows);
  const sectionChips =
    shownSections.length > 0 ? (
      <DocumentSections
        sections={shownSections}
        counts={{
          variables: variableCount,
          headers: Object.keys(headers).length,
          extensions: extensionCount,
        }}
        variables={{
          open: variablesOpen,
          // A request to focus a variable ends with the panel, so opening it again does not repeat it.
          onOpenChange: open => {
            setVariablesOpen(open);
            if (!open) setFocusVariable(undefined);
          },
          focus: focusVariable,
          wide: nestedVariables,
        }}
        onRun={run}
        runKeys={runKeys}
        labels={labels}
      />
    ) : undefined;
  const documentActions = (
    <>
      <Button
        iconOnly
        variant="ghost"
        size="sm"
        icon="terminal"
        // The in-process endpoint is not an address curl could reach.
        label={local ? labels.copyCurlNeedsEndpoint : labels.copyCurl}
        disabled={local}
        onClick={copyCurl}
      />
      {save ? (
        <SaveControl
          savedIn={savedIn}
          changed={changed}
          saving={saving}
          name={documentName}
          collections={collections}
          canCreate={create !== undefined}
          onSave={saveTo}
          labels={labels}
        />
      ) : null}
    </>
  );

  return (
    <div {...instanceAttr} ref={container} className={documentPaneStyles.container}>
      <PaneHead kind="documentControls">
        {documents ? (
          <div className={documentPaneStyles.fixed}>
            <FilterChip
              surface="inset"
              chip={{
                name: groupLabels.openDocuments,
                icon: 'files',
                value: documentName || groupLabels.untitled,
                dot: othersUnsaved ? groupLabels.othersUnsaved : undefined,
                panel: {
                  kind: 'panel',
                  open: documents.open,
                  onOpenChange: documents.onOpenChange,
                  content: (
                    <div {...scope} className={documentPaneStyles.documents}>
                      <DocumentsList onPick={() => documents.onOpenChange(false)} />
                      {/* Inline fields has no panel beside the document, so the library is here too. */}
                      {compose ? (
                        <OperationsList floating onPick={() => documents.onOpenChange(false)} />
                      ) : null}
                    </div>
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
      ) : null}
      {compose && !composing ? (
        // No editor to hold them, so the chips sit in their own row at the foot.
        sectionChips ? (
          <div className={documentPaneStyles.foot}>{sectionChips}</div>
        ) : null
      ) : (
        <div className={documentPaneStyles.editor}>
          {/* A new editor per document, so undo never reaches into another document's text. */}
          <Editor
            key={documentId}
            language="graphql"
            actions={actions}
            extraActions={documentActions}
            startActions={sectionChips}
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
