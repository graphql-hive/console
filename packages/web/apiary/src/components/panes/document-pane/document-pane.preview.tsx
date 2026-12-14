import { useState, type ReactNode } from 'react';
import { createPreview, type NavPath } from 'react-foundry';
import { graphiqlTestSchema } from '../../../shared';
import { ApiaryProvider } from '../../../state';
import { createApiaryStore, LOCAL_ENDPOINT } from '../../../store';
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

export const Compose = createPreview({
  label: 'Compose view',
  render: () => (
    <Framed endpoint={LOCAL_ENDPOINT}>
      <DocumentPane compose />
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

const withArguments = `query ExampleQuery {
  hasArgs(string: "a")
  test {
    id
  }
}
`;

// A picked field lists the arguments it does not pass, each a row to tick.
export const ComposeArguments = createPreview({
  label: 'Compose view, arguments',
  render: () => (
    <div style={{ width: 506, height: 520 }}>
      <ApiaryProvider
        endpoint={LOCAL_ENDPOINT}
        schema={graphiqlTestSchema}
        defaultQuery={withArguments}
      >
        <DocumentPane compose />
      </ApiaryProvider>
    </div>
  ),
});

// The counts a host passes in: fields the operation leaves out show how often they are requested.
export const ComposeWithUsage = createPreview({
  label: 'Compose view, with usage',
  render: () => (
    <Framed endpoint={LOCAL_ENDPOINT}>
      <DocumentPane
        compose
        fieldUsage={{
          period: '30d',
          counts: {
            'Test.person': 4100,
            'Test.image': 18_600,
            'Test.union': 1,
            'Test.deprecatedField': 0,
            'Test.longDescriptionType': 2200,
          },
        }}
      />
    </Framed>
  ),
});

export const ComposeNoSchema = createPreview({
  label: 'Compose view, no schema',
  render: () => (
    <div style={{ width: 506, height: 520 }}>
      <ApiaryProvider endpoint="https://example.com/graphql" defaultQuery={query}>
        <DocumentPane compose />
      </ApiaryProvider>
    </div>
  ),
});

export const ComposeNoSchemaHostMessage = createPreview({
  label: "Compose view, no schema, the host's message",
  render: () => (
    <div style={{ width: 506, height: 520 }}>
      <ApiaryProvider endpoint="https://example.com/graphql" defaultQuery={query}>
        <DocumentPane
          compose
          noSchema={{
            title: 'This target has no schema yet.',
            body: 'Lab lists fields from the latest published schema. Publish one and its fields show up here to pick from.',
            link: { label: 'How to publish a schema', href: 'https://example.com/docs' },
          }}
        />
      </ApiaryProvider>
    </div>
  ),
});

const Loading = () => {
  // eslint-disable-next-line react/hook-use-state
  const [store] = useState(() => {
    const created = createApiaryStore({ persist: false });
    created.setState({ schemaStatus: 'connecting' });
    return created;
  });
  return (
    <div style={{ width: 506, height: 520 }}>
      <ApiaryProvider store={store}>
        <DocumentPane compose />
      </ApiaryProvider>
    </div>
  );
};

export const ComposeLoading = createPreview({
  label: 'Compose view, loading',
  render: () => <Loading />,
});
