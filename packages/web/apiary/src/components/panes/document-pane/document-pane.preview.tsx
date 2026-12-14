import { useState, type ReactNode } from 'react';
import { createPreview, type NavPath } from 'react-foundry';
import { graphiqlTestSchema } from '../../../shared';
import { ApiaryProvider } from '../../../state';
import { LOCAL_ENDPOINT } from '../../../store';
import { DocumentPane } from './document-pane';

export const nav: NavPath = 'Panes/Document Pane';

const query = `query ExampleQuery($first: Int = 3) {
  isTest
  test {
    id
  }
}
`;

const Framed = ({ endpoint, children }: { endpoint: string; children: ReactNode }) => (
  <div style={{ width: 506, height: 520 }}>
    <ApiaryProvider
      endpoint={endpoint}
      schema={graphiqlTestSchema}
      defaultQuery={query}
      defaultVariables={'{\n  "first": 2\n}'}
    >
      {children}
    </ApiaryProvider>
  </div>
);

// Runs in-process against the bundled schema, so Run works with no server.
export const LocalExecution = createPreview({
  label: 'In-process execution',
  render: () => (
    <Framed endpoint={LOCAL_ENDPOINT}>
      <DocumentPane />
    </Framed>
  ),
});

// A real address, so More offers Copy as cURL.
export const WithAnEndpoint = createPreview({
  label: 'With an endpoint',
  render: () => (
    <Framed endpoint="https://example.com/graphql">
      <DocumentPane />
    </Framed>
  ),
});

const needsVariable = `query ProductPage($id: ID!, $first: Int = 3) {
  hasArgs(id: $id, int: $first)
}
`;

// Run with no value for $id opens Variables on its input. Hover a closed chip to see what it holds.
export const RequiredVariable = createPreview({
  label: 'A required variable with no value',
  render: () => (
    <div style={{ width: 506, height: 520 }}>
      <ApiaryProvider
        endpoint={LOCAL_ENDPOINT}
        schema={graphiqlTestSchema}
        defaultQuery={needsVariable}
        defaultVariables={'{\n  "first": 2\n}'}
        headers={{ authorization: 'Bearer token', 'x-client': 'lab' }}
      >
        <DocumentPane />
      </ApiaryProvider>
    </div>
  ),
});

const collections = [
  { id: 'storefront', name: 'Storefront' },
  { id: 'checkout', name: 'Checkout' },
];

// The host keeps where a document is saved. Here that is one piece of state.
const Saving = ({ width }: { width: number }) => {
  const [savedIn, setSavedIn] = useState<string>();
  return (
    <div style={{ width, height: 520 }}>
      <ApiaryProvider endpoint={LOCAL_ENDPOINT} schema={graphiqlTestSchema} defaultQuery={query}>
        <DocumentPane
          save={{
            collections,
            savedIn,
            changed: true,
            note: 'Everyone who can open this target sees the collection.',
            onSave: ({ collectionId }) => setSavedIn(collectionId),
          }}
        />
      </ApiaryProvider>
    </div>
  );
};

export const WithSave = createPreview({
  label: 'With Save',
  render: () => <Saving width={640} />,
});

export const WithSaveNarrow = createPreview({
  label: 'With Save, narrow',
  render: () => <Saving width={420} />,
});
