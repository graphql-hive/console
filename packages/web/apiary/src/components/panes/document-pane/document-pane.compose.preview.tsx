import { useState, type ReactNode } from 'react';
import { createPreview, type NavPath } from 'react-foundry';
import { ApiaryProvider, type ApiaryData } from '../../../state';
import { createApiaryStore, LOCAL_ENDPOINT } from '../../../store';
import { demoAnnotations, demoOperation, demoSchema, demoTags } from '../../../testing/demo';
import { DocumentPane } from './document-pane';

export const nav: NavPath = 'Panes/Document Pane/Inline Fields View';

const { query, variables } = demoOperation;

const Framed = ({
  endpoint,
  data,
  children,
}: {
  endpoint: string;
  data?: ApiaryData;
  children: ReactNode;
}) => (
  <div style={{ width: 506, height: 520 }}>
    <ApiaryProvider
      connection={{ endpoint, schema: demoSchema }}
      defaults={{ query, variables }}
      data={data}
    >
      {children}
    </ApiaryProvider>
  </div>
);

export const Fields = createPreview({
  label: 'Fields',
  render: () => (
    <Framed endpoint={LOCAL_ENDPOINT}>
      <DocumentPane compose />
    </Framed>
  ),
});

const withArguments = `query Products {
  products(inStock: true) {
    upc
    name
  }
}
`;

// A picked field lists the arguments it does not pass, each a row to tick.
export const Arguments = createPreview({
  label: 'Arguments',
  render: () => (
    <div style={{ width: 506, height: 520 }}>
      <ApiaryProvider
        connection={{ endpoint: LOCAL_ENDPOINT, schema: demoSchema }}
        defaults={{ query: withArguments }}
      >
        <DocumentPane compose />
      </ApiaryProvider>
    </div>
  ),
});

// What a host says about each field, here how often it was requested in the last 30 days and the
// subgraph that owns it, ends the unused field's row.
export const WithFieldNotes = createPreview({
  label: 'With field notes',
  render: () => (
    <Framed endpoint={LOCAL_ENDPOINT} data={{ annotations: demoAnnotations, tags: demoTags }}>
      <DocumentPane compose />
    </Framed>
  ),
});

export const NoSchema = createPreview({
  label: 'No schema',
  render: () => (
    <div style={{ width: 506, height: 520 }}>
      <ApiaryProvider connection={{ endpoint: 'https://example.com/graphql' }} defaults={{ query }}>
        <DocumentPane compose />
      </ApiaryProvider>
    </div>
  ),
});

export const NoSchemaHostMessage = createPreview({
  label: "No schema, the host's message",
  render: () => (
    <div style={{ width: 506, height: 520 }}>
      <ApiaryProvider connection={{ endpoint: 'https://example.com/graphql' }} defaults={{ query }}>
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

const LoadingPane = () => {
  // eslint-disable-next-line react/hook-use-state
  const [store] = useState(() => {
    const created = createApiaryStore();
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

export const Loading = createPreview({
  label: 'Loading',
  render: () => <LoadingPane />,
});
