import { useState, type ReactNode } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import type { ApiaryLabelsOverride } from '../../../labels/labels';
import { graphiqlTestSchema } from '../../../shared';
import {
  ApiaryProvider,
  type ApiaryConnection,
  type ApiaryData,
  type ApiaryDefaults,
  type ApiarySetup,
} from '../../../state';
import {
  createApiaryStore,
  createTransport,
  LOCAL_ENDPOINT,
  type TransportFactory,
} from '../../../store';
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
  setup?: ApiarySetup;
  labels?: ApiaryLabelsOverride;
};

const Framed = ({ children, connection, defaults, data, setup, labels }: FramedProps) => (
  <div style={{ width: 1280, height: 720 }}>
    <ApiaryProvider
      connection={{ endpoint: LOCAL_ENDPOINT, schema: graphiqlTestSchema, ...connection }}
      defaults={{ query, ...defaults }}
      data={data}
      labels={labels}
      setup={{ ...setup }}
    >
      {children}
    </ApiaryProvider>
  </div>
);

const scripts = {
  runs: `const email = await lab.prompt("Email", "", { placeholder: "user@example.com" });
lab.environment.set("email", email);
console.info("Signed in as", email);
`,
  fails: `console.log("Reading the token");
const token = lab.environment.get("token");
token.trim();
`,
};

// The gateway's answer with its plan in the extensions, as a gateway that sends plans does.
const withPlan: TransportFactory = options => {
  const transport = createTransport(options);
  return {
    async *execute(request, options) {
      for await (const result of transport.execute(request, options)) {
        yield { ...result, extensions: { ...(result.extensions as object), queryPlan: cartPlan } };
      }
    },
  };
};

const annotations = new Map([
  ['Query.isTest', { value: '48.2k requests' }],
  ['Query.test', { value: 'no requests in 30d' }],
]);

const tags = new Map([['Query.isTest', { label: 'Payments' }]]);

type PlaygroundProps = {
  view: 'browse' | 'compose' | 'classic';
  schema: 'loaded' | 'none';
  endpoint: 'live' | 'none, mock only';
  access: 'editor' | 'view only';
  preflight: 'off' | 'runs' | 'fails';
  collections: boolean;
  annotations: boolean;
  queryPlan: boolean;
  providedHeaders: boolean;
  labels: boolean;
};

// Each control is one provider option. `defaults` and `setup` are read once, so the preview remounts
// on every change.
const PlaygroundLab = (props: PlaygroundProps) => {
  const viewOnly = props.access === 'view only';
  const mockOnly = props.endpoint === 'none, mock only';
  return (
    <Framed
      connection={{
        endpoint: mockOnly ? '' : LOCAL_ENDPOINT,
        schema: props.schema === 'loaded' ? graphiqlTestSchema : undefined,
        headers: props.providedHeaders
          ? { 'x-client-name': 'lab', 'x-client-version': '1.4.0' }
          : undefined,
      }}
      defaults={{
        view: props.view,
        preflightScript: props.preflight === 'off' ? undefined : scripts[props.preflight],
        preflightEnabled: props.preflight !== 'off',
      }}
      data={{
        annotations: props.annotations ? annotations : undefined,
        tags: props.annotations ? tags : undefined,
        collections: props.collections ? collections : undefined,
        save:
          viewOnly || !props.collections
            ? undefined
            : { collections: collections.map(({ id, name }) => ({ id, name })), onSave: () => {} },
        preflight: props.preflight === 'off' ? undefined : { sharedWith: 'production' },
        queryPlan: props.queryPlan
          ? { help: { label: 'How to send query plans', href: '#' } }
          : undefined,
        permissions: {
          readOnly: viewOnly,
          collectionsReadOnly: viewOnly,
          liveDisabled: mockOnly,
          note: viewOnly
            ? 'You can run this operation. Your role cannot save changes to it.'
            : undefined,
        },
      }}
      setup={{ transport: props.queryPlan ? withPlan : undefined }}
      labels={props.labels ? { documentPane: { run: 'Send' } } : undefined}
    >
      <Lab mode />
    </Framed>
  );
};

/**
 * The provider's options as controls, to try them together. `queryPlan` turns on the Query plan tab
 * and has every Live run answer with a plan. `providedHeaders` passes two headers, listed under
 * Headers as provided. `labels` renames Run to Send through the provider.
 */
export const Playground = createPreview({
  controls: defineControls({
    view: { type: 'radio', options: ['browse', 'compose', 'classic'], default: 'browse' },
    schema: { type: 'radio', options: ['loaded', 'none'], default: 'loaded' },
    endpoint: { type: 'radio', options: ['live', 'none, mock only'], default: 'live' },
    access: { type: 'radio', options: ['editor', 'view only'], default: 'editor' },
    preflight: { type: 'radio', options: ['off', 'runs', 'fails'], default: 'off' },
    collections: { type: 'boolean', default: true },
    annotations: { type: 'boolean', default: false },
    queryPlan: { type: 'boolean', default: false },
    providedHeaders: { type: 'boolean', default: false },
    labels: { type: 'boolean', default: false },
  }),
  render: values => <PlaygroundLab key={Object.values(values).join(' ')} {...values} />,
});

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

// The schema as a tree beside the document.
export const Classic = createPreview({
  label: 'Classic view',
  render: () => (
    <Framed defaults={{ view: 'classic' }}>
      <Lab mode />
    </Framed>
  ),
});

// A target that has published nothing: Browse and Compose have no fields to list and say so.
export const NoSchema = createPreview({
  label: 'No schema',
  render: () => (
    <Framed connection={{ schema: undefined }}>
      <Lab mode />
    </Framed>
  ),
});

// A gateway that sends its plan: the response has a Query plan tab, which fills on Run.
export const QueryPlanOnRun = createPreview({
  label: 'Query plan on Run',
  render: () => (
    <Framed
      data={{ queryPlan: { help: { label: 'How to send query plans', href: '#' } } }}
      setup={{ transport: withPlan }}
    >
      <Lab mode />
    </Framed>
  ),
});
