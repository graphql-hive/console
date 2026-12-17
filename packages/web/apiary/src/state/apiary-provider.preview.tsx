import { useState } from 'react';
import { createPreview, type NavPath } from 'react-foundry';
import { OperationsList } from '../components/bricks/operations-list/operations-list';
import { DocumentPane } from '../components/panes/document-pane/document-pane';
import { createApiaryStore, LOCAL_ENDPOINT, type ApiaryOnChange } from '../store';
import { demoSchema } from '../testing/demo';
import { ApiaryProvider } from './apiary-provider';

export const nav: NavPath = 'Provider';

const connection = { endpoint: LOCAL_ENDPOINT, schema: demoSchema };
const query =
  'query Me {\n  me {\n    displayName\n  }\n}\n\nquery Products {\n  products {\n    upc\n    name\n  }\n}\n';
const row = { display: 'flex', gap: 24, width: 960, height: 420, padding: 24 } as const;
const cell = { flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' } as const;

// Two providers are two Apiaries: each has its own document, variables and runs. Type in one and
// the other stays as it was.
export const SeparateProviders = createPreview({
  label: 'One provider each',
  render: () => (
    <div style={row}>
      {[0, 1].map(side => (
        <div key={side} style={cell}>
          <ApiaryProvider connection={connection} defaults={{ query }}>
            <DocumentPane />
          </ApiaryProvider>
        </div>
      ))}
    </div>
  ),
});

const SharedStore = () => {
  // eslint-disable-next-line react/hook-use-state
  const [store] = useState(() => createApiaryStore({ initialState: { ...connection, query } }));
  return (
    <div style={row}>
      <div style={{ ...cell, flex: 'none', width: 280 }}>
        <ApiaryProvider store={store}>
          <OperationsList />
        </ApiaryProvider>
      </div>
      <div style={cell}>
        <ApiaryProvider store={store}>
          <DocumentPane />
        </ApiaryProvider>
      </div>
    </div>
  );
};

// Two providers given one store are one Apiary in two places: the same documents, endpoint and
// runs. The list on the left is the open document's operations, and picking one moves the caret on
// the right. This is for showing one Lab in two places, not for sharing between two editors.
export const OneStore = createPreview({
  label: 'One store, two places',
  render: () => <SharedStore />,
});

const provided = { 'x-client-name': 'lab' };
const keys = [
  'documents',
  'recentRuns',
  'environment',
  'headers',
  'preflightScript',
  'preflightEnabled',
  'settings',
] as const;

const Saving = () => {
  const [calls, setCalls] = useState<string[]>([]);
  const onChange: ApiaryOnChange = Object.fromEntries(
    keys.map(key => [
      key,
      (value: unknown) =>
        setCalls(previous => [`${key}: ${JSON.stringify(value)}`, ...previous].slice(0, 12)),
    ]),
  );
  return (
    <div style={row}>
      <div style={cell}>
        <ApiaryProvider
          connection={{ ...connection, headers: provided }}
          defaults={{ query }}
          onChange={onChange}
        >
          <DocumentPane />
        </ApiaryProvider>
      </div>
      <pre style={{ ...cell, overflow: 'auto', margin: 0, font: '12px/1.5 monospace' }}>
        {calls.length ? calls.join('\n\n') : 'Type, run or change a header.'}
      </pre>
    </div>
  );
};

// Apiary stores nothing. Each `onChange` callback is called with the new value, newest first on the
// right, for the host to save. Open Headers and turn one off, or type in the document.
export const SavingCalls = createPreview({
  label: 'Saving',
  render: () => <Saving />,
});
