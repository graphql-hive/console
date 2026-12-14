import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Prec } from '@codemirror/state';
import { keymap } from '@codemirror/view';
import {
  ActionLink,
  Button,
  FilterChip,
  Menu,
  MenuFooter,
  SegmentedControl,
  Toggle,
  type LinkAction,
} from '@graphql-hive/honeycomb-primitives';
import { formatToken } from '../../../keyboard/format';
import { isApplePlatform } from '../../../keyboard/platform';
import { SHORTCUTS } from '../../../keyboard/shortcuts';
import { useShortcut } from '../../../keyboard/use-shortcut';
import { useLabels } from '../../../labels/use-labels';
import { operationOptions, type OperationKind } from '../../../shared/operation-kinds';
import { useAppStore } from '../../../state';
import { useInstanceAttr } from '../../../state/instance-id';
import { isUnsaved, LOCAL_ENDPOINT, parseVariables } from '../../../store';
import { scope } from '../../../theme/scope';
import { composeExtension } from '../../bricks/editor/codemirror/compose';
import type { ComposeTarget } from '../../bricks/editor/codemirror/compose-marks';
import { Editor } from '../../bricks/editor/editor';
import { useOperationExtensions } from '../../bricks/editor/hooks/use-operation-extensions';
import { FieldSearch } from '../../bricks/field-search/field-search';
import { HeadersEditor } from '../../bricks/headers-editor/headers-editor';
import { firstOperationName } from '../../bricks/operations-list/document-operations';
import { SkeletonBars, type SkeletonBar } from '../../bricks/skeleton-bars/skeleton-bars';
import { isNested, operationVariables } from '../../bricks/variables-form/variable-fields';
import { VariablesForm } from '../../bricks/variables-form/variables-form';
import { useCopy } from '../copy-text';
import { curlCommand } from './curl-command';
import type { DocumentPaneLabels } from './document-pane.labels';
import { SaveControl, SaveForm, useSaveDocument } from './save-control';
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

// A popover is drawn outside the pane, so what it holds needs the scope again.
// Each editor brings its own heading, with its switch of views in it. The run key works from
// inside, so a value can be changed and tried without closing the popover.
const Panel = ({
  onRun,
  runKeys,
  wide = false,
  labels,
  children,
}: {
  onRun: () => void;
  runKeys: readonly string[];
  wide?: boolean;
  labels: DocumentPaneLabels;
  children: ReactNode;
}) => (
  <div
    {...scope}
    className={wide ? documentPaneStyles.widePanel : documentPaneStyles.panel}
    onKeyDown={event => {
      if (event.key !== 'Enter' || !(event.metaKey || event.ctrlKey)) return;
      event.preventDefault();
      onRun();
    }}
  >
    {children}
    <MenuFooter
      density="dense"
      hints={[{ keys: ['esc'], label: labels.hintClose }]}
      endHint={{ keys: runKeys, label: labels.hintRun }}
    />
  </div>
);

const PREVIEW_ROWS = 6;

// What a closed chip holds, as rows for its tooltip. Nothing when it holds nothing.
const preview = (rows: string[][], labels: DocumentPaneLabels) =>
  rows.length === 0 ? undefined : (
    <span className={documentPaneStyles.preview}>
      {rows.slice(0, PREVIEW_ROWS).map(([name, value]) => (
        <span key={name} className={documentPaneStyles.previewRow}>
          <span>{name}</span>
          {value === undefined ? null : (
            <span className={documentPaneStyles.previewValue}>{value}</span>
          )}
        </span>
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
 * The operation document: a row of controls (Variables, Headers, More and Run) over the editor.
 * A new document is saved from More, under Save to collection; a saved one gets Save before Run.
 * Variables and headers open from their chips, which show how many are set. Save, the note under
 * the controls and what Compose says about each field come from the host's `data`.
 */
export const DocumentPane = ({ compose = false, noSchema, labels: own }: DocumentPaneProps) => {
  const labels = useLabels('documentPane', own);
  const { save, permissions, annotations, tags } = useAppStore.use.data();
  const note = permissions?.note;
  const {
    schema,
    schemaStatus,
    activeDocumentId: documentId,
    query,
    variables,
    savedCopy,
    headers,
    endpoint,
    operationName,
    pendingSelection,
    setQuery,
    setOperationName,
    setCursor,
    toggleField,
    execute,
    cancel,
    status,
  } = useAppStore.pick(
    'schema',
    'schemaStatus',
    'activeDocumentId',
    'query',
    'variables',
    'savedCopy',
    'headers',
    'endpoint',
    'operationName',
    'pendingSelection',
    'setQuery',
    'setOperationName',
    'setCursor',
    'toggleField',
    'execute',
    'cancel',
    'status',
  );
  const documentTitle = useAppStore.use
    .documents()
    .find(document => document.id === documentId)?.title;

  const instanceAttr = useInstanceAttr();
  const operation = useOperationExtensions({
    onActiveOperationChange: setOperationName,
    onSelectionChange: setCursor,
    pendingSelection,
  });

  const declared = useMemo(
    () => operationVariables({ query, operationName, schema: schema ?? undefined }),
    [query, operationName, schema],
  );
  const parsed = parseVariables(variables);
  const [variablesOpen, setVariablesOpen] = useState(false);
  const [focusVariable, setFocusVariable] = useState<{ name: string; nonce: number }>();

  // A required variable with no value would only come back as an error, so Run opens Variables on
  // its input in place of sending the operation.
  const run = () => {
    const values: Record<string, unknown> = parsed.ok ? (parsed.value ?? {}) : {};
    const missing =
      declared.ok && parsed.ok
        ? declared.variables.find(
            variable =>
              variable.shape.required &&
              (values[variable.name] === undefined || values[variable.name] === null),
          )
        : undefined;
    if (missing) {
      setFocusVariable(previous => ({ name: missing.name, nonce: (previous?.nonce ?? 0) + 1 }));
      setVariablesOpen(true);
      return;
    }
    void execute();
  };
  const latestRun = useRef(run);
  useEffect(() => {
    latestRun.current = run;
  });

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
  const latestToggle = useRef(toggleField);
  useEffect(() => {
    latestToggle.current = toggleField;
  });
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
    [composing, schema, unusedFields, emptyRoot, annotations, tags],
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
  const running = status === 'fetching' || status === 'streaming';

  const local = endpoint === LOCAL_ENDPOINT;
  const documentName = documentTitle ?? firstOperationName(query) ?? '';
  // In a narrow pane a saved document's Save moves into More, so Run keeps its room.
  const savedIn = savedCopy?.collectionId;
  const changed = isUnsaved({ query, variables, savedCopy });
  const saveInMore = save !== undefined && savedIn !== undefined && narrow;
  const [moreOpen, setMoreOpen] = useState(false);
  const saveDocument = useSaveDocument(save, own);
  const [saving, setSaving] = useState(false);
  const saveTo = (to: { name: string; collectionId: string }) => {
    if (documentId === undefined) return;
    setSaving(true);
    void saveDocument(documentId, to).finally(() => setSaving(false));
  };
  const copy = useCopy();
  const copyCurl = () =>
    copy(
      curlCommand({
        endpoint,
        headers,
        query,
        variables: parsed.ok ? parsed.value : undefined,
        operationName,
      }),
      labels.copiedCurl,
    );

  return (
    <div {...instanceAttr} ref={container} className={documentPaneStyles.container}>
      <div className={documentPaneStyles.controls}>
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
                onOpenChange: setVariablesOpen,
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
              save !== undefined &&
                savedIn === undefined && {
                  type: 'panel',
                  label: labels.saveToCollection,
                  disabled: saving,
                  content: (
                    <SaveForm
                      save={save}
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
            ]}
          />
          {save && savedIn !== undefined && !saveInMore ? (
            <SaveControl
              disabled={!changed || saving}
              onSave={() => saveTo({ name: documentName, collectionId: savedIn })}
              labels={labels}
            />
          ) : null}
          {running ? (
            <Button variant="secondary" size="sm" onClick={cancel}>
              {labels.stop}
            </Button>
          ) : (
            <Button
              variant="primary"
              size="sm"
              shortcut={narrow ? undefined : runKeys}
              aria-label={operationName ? labels.runOperation(operationName) : undefined}
              onClick={run}
            >
              {operationName && !narrow ? labels.runOperation(operationName) : labels.run}
            </Button>
          )}
        </div>
      </div>
      {note ? <div className={documentPaneStyles.note}>{note}</div> : null}
      {composing && query.trim() === '' && rootOptions.length > 1 ? (
        <div className={documentPaneStyles.operationType}>
          <SegmentedControl
            size="sm"
            aria-label={labels.operationType}
            options={rootOptions}
            value={emptyRoot}
            onValueChange={value => setEmptyRoot(value as OperationKind)}
          />
        </div>
      ) : null}
      {compose && !composing ? (
        schemaStatus === 'connecting' ? (
          <SkeletonBars
            label={labels.loadingSchema}
            bars={SKELETON_BARS}
            look="code"
            className={documentPaneStyles.skeleton}
          />
        ) : (
          <div className={documentPaneStyles.message}>
            <div className={documentPaneStyles.messageTitle}>
              {noSchema?.title ?? labels.noSchemaTitle}
            </div>
            <div className={documentPaneStyles.messageBody}>
              {noSchema?.body ?? labels.noSchemaBody}
            </div>
            {noSchema?.link ? <ActionLink kind="external" action={noSchema.link} /> : null}
          </div>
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
            extensions={extensions}
          />
        </div>
      )}
    </div>
  );
};
