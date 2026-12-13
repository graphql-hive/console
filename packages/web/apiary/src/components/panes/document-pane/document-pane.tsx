import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Prec } from '@codemirror/state';
import { keymap } from '@codemirror/view';
import { Button, FilterChip, Menu } from '@graphql-hive/honeycomb-primitives';
import { formatToken } from '../../../keyboard/format';
import { isApplePlatform } from '../../../keyboard/platform';
import { SHORTCUTS } from '../../../keyboard/shortcuts';
import { useShortcut } from '../../../keyboard/use-shortcut';
import { useAppStore } from '../../../state';
import { useInstanceAttr } from '../../../state/instance-id';
import { LOCAL_ENDPOINT, parseVariables } from '../../../store';
import { scope } from '../../../theme/scope';
import { HeadersEditor } from '../../bricks/connection-bar/components/headers-editor';
import { Editor } from '../../bricks/editor/editor';
import { useOperationExtensions } from '../../bricks/editor/hooks/use-operation-extensions';
import { VariablesForm } from '../../bricks/variables-form/variables-form';
import { copyText } from '../copy-text';
import { curlCommand } from './curl-command';
import { documentPaneStyles } from './document-pane.css';

const NARROW_PX = 480;

// A popover is drawn outside the pane, so what it holds needs the scope again.
// Each editor brings its own heading, with its switch of views in it. The run key works from
// inside, so a value can be changed and tried without closing the popover.
const Panel = ({ onRun, children }: { onRun: () => void; children: ReactNode }) => (
  // eslint-disable-next-line jsx-a11y/no-static-element-interactions
  <div
    {...scope}
    className={documentPaneStyles.panel}
    onKeyDown={event => {
      if (event.key !== 'Enter' || !(event.metaKey || event.ctrlKey)) return;
      event.preventDefault();
      onRun();
    }}
  >
    {children}
  </div>
);

/**
 * The operation document: a row of controls (Variables, Headers, More and Run) over the editor.
 * Variables and headers open from their chips, which show how many are set.
 */
export const DocumentPane = () => {
  const schema = useAppStore.use.schema();
  const documentId = useAppStore.use.activeDocumentId();
  const query = useAppStore.use.query();
  const variables = useAppStore.use.variables();
  const headers = useAppStore.use.headers();
  const endpoint = useAppStore.use.endpoint();
  const operationName = useAppStore.use.operationName();
  const pendingSelection = useAppStore.use.pendingSelection();
  const setQuery = useAppStore.use.setQuery();
  const setOperationName = useAppStore.use.setOperationName();
  const setCursor = useAppStore.use.setCursor();
  const execute = useAppStore.use.execute();
  const cancel = useAppStore.use.cancel();
  const status = useAppStore.use.status();

  const instanceAttr = useInstanceAttr();
  const operation = useOperationExtensions({
    onActiveOperationChange: setOperationName,
    onSelectionChange: setCursor,
    pendingSelection,
  });

  const run = () => void execute();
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
  const extensions = useMemo(() => [operation, runKey], [operation, runKey]);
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

  const parsed = parseVariables(variables);
  const variableCount = parsed.ok ? Object.keys(parsed.value ?? {}).length : 0;
  const running = status === 'fetching' || status === 'streaming';

  const copyCurl = () =>
    copyText(
      curlCommand({
        endpoint,
        headers,
        query,
        variables: parsed.ok ? parsed.value : undefined,
        operationName,
      }),
    );

  return (
    <div {...instanceAttr} ref={container} className={documentPaneStyles.container}>
      <div className={documentPaneStyles.controls}>
        <div className={documentPaneStyles.fixed}>
          <FilterChip
            surface="inset"
            chip={{
              name: 'Variables',
              value: variableCount,
              panel: {
                kind: 'menu',
                content: (
                  <Panel onRun={run}>
                    <VariablesForm />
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
              value: Object.keys(headers).length,
              panel: {
                kind: 'menu',
                content: (
                  <Panel onRun={run}>
                    <HeadersEditor />
                  </Panel>
                ),
              },
            }}
          />
        </div>
        <div className={documentPaneStyles.actions}>
          <Menu
            align="end"
            trigger={<Button iconOnly variant="ghost" size="sm" icon="dots-three" label="More" />}
            items={[
              {
                label: 'Copy as cURL',
                // The in-process endpoint is not an address curl could reach.
                disabled: endpoint === LOCAL_ENDPOINT,
                onSelect: copyCurl,
              },
            ]}
          />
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
    </div>
  );
};
