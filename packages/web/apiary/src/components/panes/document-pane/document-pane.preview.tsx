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
