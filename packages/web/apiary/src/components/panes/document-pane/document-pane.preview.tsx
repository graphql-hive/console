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
      connection={{ endpoint, schema: graphiqlTestSchema }}
      defaults={{ query, variables: '{\n  "first": 2\n}' }}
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
        connection={{
          endpoint: LOCAL_ENDPOINT,
          schema: graphiqlTestSchema,
          headers: { authorization: 'Bearer token', 'x-client': 'lab' },
        }}
        defaults={{ query: needsVariable, variables: '{\n  "first": 2\n}' }}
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

// The host does the saving. Where a document is saved, and whether it has changed since, is kept
// with the document: save it once, then edit it to get Save back.
const later = <T,>(answer: () => T) =>
  new Promise<T>((resolve, reject) => {
    setTimeout(() => {
      try {
        resolve(answer());
      } catch (error) {
        reject(error as Error);
      }
    }, 1200);
  });

const Saving = ({ width, fails = false }: { width: number; fails?: boolean }) => (
  <div style={{ width, height: 520 }}>
    <ApiaryProvider
      connection={{ endpoint: LOCAL_ENDPOINT, schema: graphiqlTestSchema }}
      defaults={{ query }}
      data={{
        save: {
          collections,
          note: 'Everyone who can open this target sees the collection.',
          onSave: () =>
            later(() => {
              if (fails) throw new Error('The host could not save.');
            }),
        },
      }}
    >
      <DocumentPane />
    </ApiaryProvider>
  </div>
);

// The host's save is refused after a moment: the document stays unsaved and a toast says why.
export const SaveFails = createPreview({
  label: 'Save fails',
  render: () => <Saving width={640} fails />,
});

export const WithSave = createPreview({
  label: 'With Save',
  render: () => <Saving width={640} />,
});

export const WithSaveNarrow = createPreview({
  label: 'With Save, narrow',
  render: () => <Saving width={420} />,
});

// A role that can run a saved operation and cannot change it: no Save, and a line that says so.
export const ViewOnly = createPreview({
  label: 'View only',
  render: () => (
    <div style={{ width: 506, height: 520 }}>
      <ApiaryProvider
        connection={{ endpoint: LOCAL_ENDPOINT, schema: graphiqlTestSchema }}
        defaults={{ query }}
        data={{
          permissions: { note: 'You can run this operation. Your role cannot save changes to it.' },
        }}
      >
        <DocumentPane />
      </ApiaryProvider>
    </div>
  ),
});
