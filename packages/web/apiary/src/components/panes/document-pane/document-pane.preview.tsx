import type { ReactNode } from 'react';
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

export const Compose = createPreview({
  label: 'Compose view',
  render: () => (
    <Framed endpoint={LOCAL_ENDPOINT}>
      <DocumentPane compose />
    </Framed>
  ),
});
