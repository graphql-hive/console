import { useState, type ReactNode } from 'react';
import { createPreview, type NavPath } from 'react-foundry';
import { graphiqlTestSchema } from '../../../shared';
import { ApiaryProvider, type ApiaryData } from '../../../state';
import { createApiaryStore, LOCAL_ENDPOINT } from '../../../store';
import { DocumentPane } from './document-pane';

export const nav: NavPath = 'Panes/Document Pane/Compose View';

const query = `query ExampleQuery($first: Int = 3) {
  isTest
  test {
    id
  }
}
`;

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
      connection={{ endpoint, schema: graphiqlTestSchema }}
      defaults={{ query, variables: '{\n  "first": 2\n}' }}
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

const withArguments = `query ExampleQuery {
  hasArgs(string: "a")
  test {
    id
  }
}
`;

// A picked field lists the arguments it does not pass, each a row to tick.
export const Arguments = createPreview({
  label: 'Arguments',
  render: () => (
    <div style={{ width: 506, height: 520 }}>
      <ApiaryProvider
        connection={{ endpoint: LOCAL_ENDPOINT, schema: graphiqlTestSchema }}
        defaults={{ query: withArguments }}
      >
        <DocumentPane compose />
      </ApiaryProvider>
    </div>
  ),
});

// What a host says about each field, here how often it is requested, ends the unused field's row.
export const WithFieldNotes = createPreview({
  label: 'With field notes',
  render: () => (
    <Framed
      endpoint={LOCAL_ENDPOINT}
      data={{
        annotations: new Map([
          ['Test.person', { value: '4.1k requests' }],
          ['Test.image', { value: '18.6k requests' }],
          ['Test.union', { value: '1 request' }],
          ['Test.deprecatedField', { value: 'no requests in 30d' }],
          ['Test.longDescriptionType', { value: '2.2k requests' }],
        ]),
        tags: new Map([['Test.person', { label: 'Accounts' }]]),
      }}
    >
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

export const Loading = createPreview({
  label: 'Loading',
  render: () => <LoadingPane />,
});
