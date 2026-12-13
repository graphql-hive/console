import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Prec } from '@codemirror/state';
import { keymap } from '@codemirror/view';
import { Button, FilterChip, Menu, MenuSectionHead } from '@graphql-hive/honeycomb-primitives';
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
import { VariablesEditor } from '../../bricks/variables-editor/variables-editor';
import { copyText } from '../copy-text';
import { curlCommand } from './curl-command';
import { documentPaneStyles } from './document-pane.css';

// A popover is drawn outside the pane, so what it holds needs the scope again.
// The headers editor brings its own heading, with the switch between rows and JSON in it.
const Panel = ({ title, children }: { title?: string; children: ReactNode }) => (
  <div {...scope} className={documentPaneStyles.panel}>
    {title ? <MenuSectionHead rule>{title}</MenuSectionHead> : null}
    {children}
  </div>
);

/**
 * The operation document: a row of controls (Variables, Headers, More and Run) over the editor.
 * Variables and headers open from their chips, which show how many are set.
 */
export const DocumentPane = () => {
  const schema = useAppStore.use.schema();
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
    <div {...instanceAttr} className={documentPaneStyles.container}>
      <div className={documentPaneStyles.controls}>
        <FilterChip
          surface="inset"
          chip={{
            name: 'Variables',
            value: variableCount,
            panel: {
              kind: 'menu',
              content: (
                <Panel title="Variables">
                  <VariablesEditor />
                </Panel>
              ),
            },
          }}
        />
        <FilterChip
          surface="inset"
          chip={{
            name: 'Headers',
            value: Object.keys(headers).length,
            panel: {
              kind: 'menu',
              content: (
                <Panel>
                  <HeadersEditor />
                </Panel>
              ),
            },
          }}
        />
        <div className={documentPaneStyles.spacer} />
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
          <Button variant="primary" size="sm" shortcut={runKeys} onClick={run}>
            {operationName ? `Run ${operationName}` : 'Run'}
          </Button>
        )}
      </div>
      <div className={documentPaneStyles.editor}>
        <Editor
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
