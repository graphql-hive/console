import { useState, type ReactNode } from 'react';
import { createPreview, type NavPath } from 'react-foundry';
import { graphiqlTestSchema } from '../../../shared';
import {
  ApiaryProvider,
  type ApiaryConnection,
  type ApiaryData,
  type ApiaryDefaults,
} from '../../../state';
import { createApiaryStore, LOCAL_ENDPOINT } from '../../../store';
import { cartPlan } from '../../panes/response-pane/query-plan/__fixtures__/plans';
import { Lab } from './lab';

export const nav: NavPath = 'Bricks/Lab';

const query = `query ExampleQuery {
  isTest
  test {
    id
  }
}
`;

type FramedProps = {
  children: ReactNode;
  connection?: ApiaryConnection;
  defaults?: ApiaryDefaults;
  data?: ApiaryData;
};

const Framed = ({ children, connection, defaults, data }: FramedProps) => (
  <div style={{ width: 1280, height: 720 }}>
    <ApiaryProvider
      connection={{ endpoint: LOCAL_ENDPOINT, schema: graphiqlTestSchema, ...connection }}
      defaults={{ query, ...defaults }}
      data={data}
      setup={{ persist: false }}
    >
      {children}
    </ApiaryProvider>
  </div>
);

// Preflight is on from the start, so Run goes through the script.
const WithScript = ({ script }: { script: string }) => (
  <Framed
    defaults={{ preflightScript: script, preflightEnabled: true }}
    data={{ preflight: { sharedWith: 'production' } }}
  >
    <Lab mode />
  </Framed>
);

// The bar switches views, opens Env variables as a tab, and switches between Live and Mock.
export const Default = createPreview(() => (
  <Framed>
    <Lab mode />
  </Framed>
));

// Run: the script asks for a value, writes it to Env variables and logs. Click Preflight for the
// script and its Test button; the gear holds the request settings.
export const WithPreflight = createPreview({
  label: 'With a preflight script',
  render: () => (
    <WithScript
      script={`const email = await lab.prompt("Email", "", { placeholder: "user@example.com" });
lab.environment.set("email", email);
console.info("Signed in as", email);
`}
    />
  ),
});

// The script throws, so the run is not sent and the Preflight tab says why.
export const PreflightFails = createPreview({
  label: 'Preflight script fails',
  render: () => (
    <WithScript
      script={`console.log("Reading the token");
const token = lab.environment.get("token");
token.trim();
`}
    />
  ),
});

const collections = [
  {
    id: 'storefront',
    name: 'Storefront',
    operations: [
      { id: 'a', name: 'isTest', query: 'query isTest {\n  isTest\n}\n' },
      { id: 'b', name: 'testId', query: 'query testId {\n  test {\n    id\n  }\n}\n' },
    ],
  },
  { id: 'checkout', name: 'Checkout flow', operations: [] },
];

// The Operations panel lists the collections; the response has a query plan, and the last button
// on its diagram is full screen. Browse shows what the host says about each field.
export const WithCollectionsAndQueryPlan = createPreview({
  label: 'With collections and a query plan',
  render: () => (
    <Framed
      defaults={{
        run: {
          response: JSON.stringify({ data: { isTest: true }, extensions: { queryPlan: cartPlan } }),
          durationMs: 142,
          exchange: {
            status: 200,
            requestHeaders: { 'content-type': 'application/json' },
            responseHeaders: { 'content-type': 'application/graphql-response+json; charset=utf-8' },
          },
        },
      }}
      data={{
        collections,
        queryPlan: { help: { label: 'How to send query plans', href: '#' } },
        annotations: new Map([
          ['Query.isTest', { value: '48.2k requests' }],
          ['Query.test', { value: 'no requests in 30d' }],
        ]),
        tags: new Map([['Query.isTest', { label: 'Payments' }]]),
      }}
    >
      <Lab mode />
    </Framed>
  ),
});

// Two tabs from a collection, one of them edited since: it carries a dot, its x asks before it
// closes, and Save is on. The other closes at once. Opened from a collection, so the store is made
// by hand: a seeded document has no collection to belong to.
const Saved = ({ viewOnly = false }: { viewOnly?: boolean }) => {
  // eslint-disable-next-line react/hook-use-state
  const [store] = useState(() => {
    const created = createApiaryStore({
      persist: false,
      initialState: { endpoint: LOCAL_ENDPOINT, schema: graphiqlTestSchema },
      data: {
        collections,
        save: viewOnly
          ? undefined
          : { collections: collections.map(({ id, name }) => ({ id, name })), onSave: () => {} },
        permissions: viewOnly
          ? {
              collectionsReadOnly: true,
              note: 'You can run this operation. Your role cannot save changes to it.',
            }
          : undefined,
      },
    });
    const [storefront] = collections;
    for (const operation of storefront?.operations ?? []) {
      created.getState().openOperation({
        query: operation.query,
        title: operation.name,
        saved: { collectionId: storefront?.id ?? '', operationId: operation.id },
      });
    }
    created.getState().closeDocument('document-1');
    created.getState().setQuery(`${created.getState().query}\n# edited`);
    return created;
  });

  return (
    <div style={{ width: 1280, height: 720 }}>
      <ApiaryProvider store={store}>
        <Lab mode />
      </ApiaryProvider>
    </div>
  );
};

export const UnsavedChanges = createPreview({
  label: 'Unsaved changes',
  render: () => <Saved />,
});

export const ViewOnly = createPreview({
  label: 'View only',
  render: () => <Saved viewOnly />,
});

// A host with no endpoint: Live is disabled and every run is answered with made-up data.
export const NoEndpoint = createPreview({
  label: 'No endpoint, mock only',
  render: () => (
    <Framed
      connection={{ endpoint: '' }}
      defaults={{ view: 'compose' }}
      data={{ permissions: { liveDisabled: true } }}
    >
      <Lab mode />
    </Framed>
  ),
});
