import type { ReactNode } from 'react';
import { createPreview, type NavPath } from 'react-foundry';
import { ApiaryProvider } from '../../../state';
import { LOCAL_ENDPOINT } from '../../../store';
import { demoCollections, demoOperation, demoSchema } from '../../../testing/demo';
import { DocumentPane } from './document-pane';

export const nav: NavPath = 'Panes/Document Pane';

const { query, variables } = demoOperation;

const Framed = ({ endpoint, children }: { endpoint: string; children: ReactNode }) => (
  <div style={{ width: 506, height: 520 }}>
    <ApiaryProvider connection={{ endpoint, schema: demoSchema }} defaults={{ query, variables }}>
      {children}
    </ApiaryProvider>
  </div>
);

// Runs in-process against the demo schema, so Run works with no server.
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

// Run with no value for $upc opens Variables on its input. Hover a closed chip to see what it holds.
export const RequiredVariable = createPreview({
  label: 'A required variable with no value',
  render: () => (
    <div style={{ width: 506, height: 520 }}>
      <ApiaryProvider
        connection={{
          endpoint: LOCAL_ENDPOINT,
          schema: demoSchema,
          headers: { authorization: 'Bearer token', 'x-client': 'lab' },
        }}
        defaults={{ query, variables: '{\n  "reviews": 2\n}' }}
      >
        <DocumentPane />
      </ApiaryProvider>
    </div>
  ),
});

const collections = demoCollections.map(({ id, name }) => ({ id, name }));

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
      connection={{ endpoint: LOCAL_ENDPOINT, schema: demoSchema }}
      defaults={{ query, variables }}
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
        connection={{ endpoint: LOCAL_ENDPOINT, schema: demoSchema }}
        defaults={{ query, variables }}
        data={{
          permissions: { note: 'You can run this operation. Your role cannot save changes to it.' },
        }}
      >
        <DocumentPane />
      </ApiaryProvider>
    </div>
  ),
});
