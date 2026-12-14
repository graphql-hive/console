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
  type SegmentedControlOption,
} from '@graphql-hive/honeycomb-primitives';
import { formatToken } from '../../../keyboard/format';
import { isApplePlatform } from '../../../keyboard/platform';
import { SHORTCUTS } from '../../../keyboard/shortcuts';
import { useShortcut } from '../../../keyboard/use-shortcut';
import { useAppStore } from '../../../state';
import { useInstanceAttr } from '../../../state/instance-id';
import { isUnsaved, LOCAL_ENDPOINT, parseVariables } from '../../../store';
import { scope } from '../../../theme/scope';
import { HeadersEditor } from '../../bricks/connection-bar/components/headers-editor';
import { composeExtension, type FieldUsage } from '../../bricks/editor/codemirror/compose';
import type { ComposeTarget, RootOperation } from '../../bricks/editor/codemirror/compose-marks';
import { Editor } from '../../bricks/editor/editor';
import { useOperationExtensions } from '../../bricks/editor/hooks/use-operation-extensions';
import { FieldSearch } from '../../bricks/field-search/field-search';
import { firstOperationName } from '../../bricks/operations-list/document-operations';
import { isNested, operationVariables } from '../../bricks/variables-form/variable-fields';
import { VariablesForm } from '../../bricks/variables-form/variables-form';
import { useCopy } from '../copy-text';
import { curlCommand } from './curl-command';
import { SaveControl, SaveForm, useSaveDocument, type DocumentSave } from './save-control';
import { documentPaneStyles } from './document-pane.css';

const NARROW_PX = 480;

const SKELETON_BARS = [1, 2, 3, 4, 5, 6, 7, 8, 9] as const;

// A popover is drawn outside the pane, so what it holds needs the scope again.
// Each editor brings its own heading, with its switch of views in it. The run key works from
// inside, so a value can be changed and tried without closing the popover.
const Panel = ({
  onRun,
  runKeys,
  wide = false,
  children,
}: {
  onRun: () => void;
  runKeys: readonly string[];
  wide?: boolean;
  children: ReactNode;
}) => (
  // eslint-disable-next-line jsx-a11y/no-static-element-interactions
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
      hints={[{ keys: ['esc'], label: 'close' }]}
      endHint={{ keys: runKeys, label: 'run, stays open' }}
    />
  </div>
);

const PREVIEW_ROWS = 6;

// What a closed chip holds, as rows for its tooltip. Nothing when it holds nothing.
const preview = (rows: string[][]) =>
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
      {rows.length > PREVIEW_ROWS ? <span>and {rows.length - PREVIEW_ROWS} more</span> : null}
    </span>
  );

export type DocumentPaneProps = {
  /**
   * The Compose view: every picked field gets a ticked box, and the fields a selection leaves out
   * are listed under it with empty boxes, so an operation can be built by ticking. Needs a schema.
   */
  compose?: boolean;
  /** Compose: how often each unused field is requested, shown at the end of its row. */
  fieldUsage?: FieldUsage;
  /** Compose: what to say when there is no schema, in the host's words. */
  noSchema?: { title: string; body: string; link?: LinkAction };
  /** Adds Save before Run. Leave it out where documents cannot be saved. */
  save?: DocumentSave;
  /** A line under the controls, such as why a role that can run the document cannot save it. */
  note?: string;
};

/**
 * The operation document: a row of controls (Variables, Headers, More and Run) over the editor.
 * A new document is saved from More, under Save to collection; a saved one gets Save before Run.
 * Variables and headers open from their chips, which show how many are set.
 */
export const DocumentPane = ({
  compose = false,
  fieldUsage,
  noSchema,
  save,
  note,
}: DocumentPaneProps) => {
  const schema = useAppStore.use.schema();
  const schemaStatus = useAppStore.use.schemaStatus();
  const documentId = useAppStore.use.activeDocumentId();
  const documentTitle = useAppStore.use
    .documents()
    .find(document => document.id === documentId)?.title;
  const query = useAppStore.use.query();
  const variables = useAppStore.use.variables();
  const savedCopy = useAppStore.use.savedCopy();
  const headers = useAppStore.use.headers();
  const endpoint = useAppStore.use.endpoint();
  const operationName = useAppStore.use.operationName();
  const pendingSelection = useAppStore.use.pendingSelection();
  const setQuery = useAppStore.use.setQuery();
  const setOperationName = useAppStore.use.setOperationName();
  const setCursor = useAppStore.use.setCursor();
  const toggleField = useAppStore.use.toggleField();
  const execute = useAppStore.use.execute();
  const cancel = useAppStore.use.cancel();
  const status = useAppStore.use.status();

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
  const [emptyRoot, setEmptyRoot] = useState<RootOperation>('query');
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
            fieldUsage,
            onToggle: (target: ComposeTarget) => latestToggle.current(target),
          })
        : [],
    [composing, schema, unusedFields, emptyRoot, fieldUsage],
  );
  const extensions = useMemo(() => [operation, runKey, composed], [operation, runKey, composed]);

  // A variable with lists or objects inside it indents, so its form gets a wider panel.
  const nestedVariables =
    declared.ok && declared.variables.some(variable => isNested(variable.shape));

  const rootOptions: SegmentedControlOption[] = [];
  if (schema?.getQueryType()) rootOptions.push({ value: 'query', label: 'Query' });
  if (schema?.getMutationType()) rootOptions.push({ value: 'mutation', label: 'Mutation' });
  if (schema?.getSubscriptionType()) {
    rootOptions.push({ value: 'subscription', label: 'Subscription' });
  }
  useShortcut('document.run', run);

  // eslint-disable-next-line react/hook-use-state
  const [runKeys] = useState(() => {
    const mac = isApplePlatform();
    return SHORTCUTS['document.run'].combo.map(token => formatToken(token, mac));
  });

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
  const saveDocument = useSaveDocument(save);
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
      'Copied as cURL',
    );

  return (
    <div {...instanceAttr} ref={container} className={documentPaneStyles.container}>
      <div className={documentPaneStyles.controls}>
        <div className={documentPaneStyles.fixed}>
          <FilterChip
            surface="inset"
            chip={{
              name: 'Variables',
              icon: 'brackets-curly',
              value: variableCount,
              preview: preview(
                Object.entries(parsed.ok ? (parsed.value ?? {}) : {}).map(([name, value]) => [
                  '$' + name,
                  JSON.stringify(value),
                ]),
              ),
              panel: {
                kind: 'menu',
                open: variablesOpen,
                onOpenChange: setVariablesOpen,
                content: (
                  <Panel onRun={run} runKeys={runKeys} wide={nestedVariables}>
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
              name: 'Headers',
              icon: 'list-dashes',
              value: Object.keys(headers).length,
              // Names only: a header's value is often a secret.
              preview: preview(Object.keys(headers).map(name => [name])),
              panel: {
                kind: 'menu',
                content: (
                  <Panel onRun={run} runKeys={runKeys}>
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
            Unused
          </label>
        ) : null}
        <div className={documentPaneStyles.actions}>
          <Menu
            align="end"
            open={moreOpen}
            onOpenChange={setMoreOpen}
            trigger={<Button iconOnly variant="ghost" size="sm" icon="dots-three" label="More" />}
            items={[
              saveInMore && {
                label: 'Save',
                disabled: !changed,
                onSelect: () => saveTo({ name: documentName, collectionId: savedIn }),
              },
              save !== undefined &&
                savedIn === undefined && {
                  type: 'panel',
                  label: 'Save to collection',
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
                    />
                  ),
                },
              {
                label: 'Copy as cURL',
                // The in-process endpoint is not an address curl could reach.
                subtitle: local ? 'Needs an endpoint address' : undefined,
                disabled: local,
                onSelect: copyCurl,
              },
            ]}
          />
          {save && savedIn !== undefined && !saveInMore ? (
            <SaveControl
              disabled={!changed || saving}
              onSave={() => saveTo({ name: documentName, collectionId: savedIn })}
            />
          ) : null}
          {running ? (
            <Button variant="secondary" size="sm" onClick={cancel}>
              Stop
            </Button>
          ) : (
            <Button
              variant="primary"
              size="sm"
              shortcut={narrow ? undefined : runKeys}
              aria-label={operationName ? `Run ${operationName}` : undefined}
              onClick={run}
            >
              {operationName && !narrow ? `Run ${operationName}` : 'Run'}
            </Button>
          )}
        </div>
      </div>
      {note ? <div className={documentPaneStyles.note}>{note}</div> : null}
      {composing && query.trim() === '' && rootOptions.length > 1 ? (
        <div className={documentPaneStyles.operationType}>
          <SegmentedControl
            size="sm"
            aria-label="Operation type"
            options={rootOptions}
            value={emptyRoot}
            onValueChange={value => setEmptyRoot(value as RootOperation)}
          />
        </div>
      ) : null}
      {compose && !composing ? (
        schemaStatus === 'connecting' ? (
          <div
            role="status"
            aria-label="Loading the schema"
            className={documentPaneStyles.skeleton}
          >
            {SKELETON_BARS.map(bar => (
              <div key={bar} className={documentPaneStyles.skeletonBar[bar]} />
            ))}
          </div>
        ) : (
          <div className={documentPaneStyles.message}>
            <div className={documentPaneStyles.messageTitle}>
              {noSchema?.title ?? 'No schema yet.'}
            </div>
            <div className={documentPaneStyles.messageBody}>
              {noSchema?.body ??
                'Compose lists the fields of the schema to tick. Once a schema is loaded, its fields show up here.'}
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
