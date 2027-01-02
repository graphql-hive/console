import { useEffect, useState, type ReactNode } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import type { ApiaryLabelsOverride } from '../../../labels/labels';
import { useLabels } from '../../../labels/use-labels';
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
  decodeSharedOperation,
  LOCAL_ENDPOINT,
  type LabPanelTab,
  type LabView,
  type SubscriptionProtocol,
  type TransportFactory,
} from '../../../store';
import {
  demoAnnotations,
  demoCollections,
  demoOperation,
  demoSchema,
  demoTags,
} from '../../../testing/demo';
import { useKeptCollections } from '../../../testing/kept-collections';
import type { LabDocumentSection } from '../../panes/document-pane/document-pane';
import { cartPlan } from '../../panes/response-pane/query-plan/__fixtures__/plans';
import type { LabResponseTab } from '../../panes/response-pane/response-pane';
import { CopyLinkButton } from '../copy-link-button/copy-link-button';
import type { LabSetting } from '../lab-bar/lab-bar';
import { LabSettingsForm, SUBSCRIPTION_PROTOCOLS } from '../lab-bar/lab-settings-form';
import { Lab } from './lab';

export const nav: NavPath = 'Bricks/Lab';

// The demo project: nectar's storefront schema, its saved operations and what its traffic says
// about each field. A Live run is answered in the page, since nothing is behind the schema.
const { query, variables } = demoOperation;
const collections = demoCollections;
const annotations = demoAnnotations;
const tags = demoTags;

type FramedProps = {
  children: ReactNode;
  connection?: ApiaryConnection;
  defaults?: ApiaryDefaults;
  data?: ApiaryData;
  setup?: ApiarySetup;
  labels?: ApiaryLabelsOverride;
};

const frame = { width: '100%', height: '100%', padding: 16, boxSizing: 'border-box' } as const;

const Framed = ({ children, connection, defaults, data, setup, labels }: FramedProps) => (
  <div style={frame}>
    <ApiaryProvider
      connection={{ endpoint: LOCAL_ENDPOINT, schema: demoSchema, ...connection }}
      defaults={{ query, variables, ...defaults }}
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

type PlaygroundProps = {
  view: LabView;
  panelTab: LabPanelTab;
  schema: 'loaded' | 'none';
  endpoint: 'live' | 'none, mock only';
  access: 'editor' | 'view only';
  preflight: 'off' | 'runs' | 'fails';
  requireApproval: boolean;
  collections: boolean;
  annotations: boolean;
  queryPlan: boolean;
  providedHeaders: boolean;
  labels: boolean;
  themes: 'off' | 'all' | 'Hive only';
  lockView: boolean;
  openDocuments: 'list' | 'tabs';
  settings: LabSetting[];
  subscriptionProtocols: SubscriptionProtocol[];
  panelTabs: LabPanelTab[];
  documentSections: LabDocumentSection[];
  responseTabs: LabResponseTab[];
};

// Each control is one provider option. `defaults` and `setup` are read once, so the preview remounts
// on every change.
const PlaygroundLab = (props: PlaygroundProps) => {
  const viewOnly = props.access === 'view only';
  const kept = useKeptCollections(
    collections,
    'Everyone who can open this target sees the collection.',
  );
  const mockOnly = props.endpoint === 'none, mock only';
  return (
    <Framed
      connection={{
        endpoint: mockOnly ? '' : LOCAL_ENDPOINT,
        schema: props.schema === 'loaded' ? demoSchema : undefined,
        headers: props.providedHeaders
          ? { 'x-client-name': 'lab', 'x-client-version': '1.4.0' }
          : undefined,
      }}
      defaults={{
        view: props.view,
        panelTab: props.panelTab,
        settings: { openDocuments: props.openDocuments },
        preflightScript: props.preflight === 'off' ? undefined : scripts[props.preflight],
        preflightEnabled: props.preflight !== 'off',
      }}
      data={{
        annotations: props.annotations ? annotations : undefined,
        tags: props.annotations ? tags : undefined,
        collections: !props.collections ? undefined : viewOnly ? { list: collections } : kept,
        preflight:
          props.preflight === 'off'
            ? undefined
            : { sharedWith: 'production', requireApproval: props.requireApproval },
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
      <Lab
        mode
        themes={props.themes === 'all' ? true : props.themes === 'Hive only' ? ['hive'] : false}
        view={props.lockView ? props.view : undefined}
        settings={props.settings}
        subscriptionProtocols={props.subscriptionProtocols}
        panelTabs={props.panelTabs}
        documentSections={props.documentSections}
        responseTabs={props.responseTabs}
      />
    </Framed>
  );
};

/**
 * The provider's options as controls, to try them together. `queryPlan` turns on the Query plan tab
 * and has every Live run answer with a plan. `providedHeaders` passes two headers, listed under
 * Headers as provided. `labels` renames Run to Send through the provider. The rest are Lab's own
 * props: `lockView` passes `view` to Lab, which drops the view switch, and each list is the subset
 * of that part Lab offers.
 */
export const Playground = createPreview({
  layout: 'fullscreen',
  controls: defineControls({
    view: { type: 'radio', options: ['panel', 'inline'], default: 'panel' },
    panelTab: {
      type: 'radio',
      options: ['schema', 'builder', 'operations'],
      default: 'schema',
    },
    schema: { type: 'radio', options: ['loaded', 'none'], default: 'loaded' },
    endpoint: { type: 'radio', options: ['live', 'none, mock only'], default: 'live' },
    access: { type: 'radio', options: ['editor', 'view only'], default: 'editor' },
    preflight: { type: 'radio', options: ['off', 'runs', 'fails'], default: 'off' },
    collections: { type: 'boolean', default: true },
    openDocuments: { type: 'select', options: ['list', 'tabs'], default: 'list' },
    annotations: { type: 'boolean', default: false },
    requireApproval: { type: 'boolean', default: false },
    queryPlan: { type: 'boolean', default: false },
    providedHeaders: { type: 'boolean', default: false },
    labels: { type: 'boolean', default: false },
    themes: { type: 'radio', options: ['off', 'all', 'Hive only'], default: 'off' },
    lockView: { type: 'boolean', default: false },
    settings: {
      type: 'list',
      of: {
        type: 'select',
        options: ['credentials', 'timeout', 'get', 'documents', 'subscriptions'],
      },
      default: ['credentials', 'timeout', 'get', 'documents', 'subscriptions'],
    },
    subscriptionProtocols: {
      type: 'list',
      of: { type: 'select', options: ['sse', 'graphql-sse', 'ws', 'legacy-ws'] },
      default: ['sse', 'graphql-sse', 'ws', 'legacy-ws'],
    },
    panelTabs: {
      type: 'list',
      of: { type: 'select', options: ['schema', 'builder', 'operations'] },
      default: ['schema', 'builder', 'operations'],
    },
    documentSections: {
      type: 'list',
      of: { type: 'select', options: ['variables', 'headers', 'extensions'] },
      default: ['variables', 'headers', 'extensions'],
    },
    responseTabs: {
      type: 'list',
      of: { type: 'select', options: ['json', 'table', 'events', 'headers'] },
      default: ['json', 'table', 'events', 'headers'],
    },
  }),
  render: values => <PlaygroundLab key={JSON.stringify(values)} {...values} />,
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
export const Default = createPreview({
  layout: 'fullscreen',
  render: () => (
    <Framed>
      <Lab mode />
    </Framed>
  ),
});

const HiveOnlySettings = () => (
  <LabSettingsForm
    labels={useLabels('labBar')}
    themes={['hive']}
    fields={['credentials', 'timeout', 'get', 'documents', 'subscriptions']}
    protocols={SUBSCRIPTION_PROTOCOLS}
  />
);

/**
 * Lab settings as `<Lab themes={['hive']} />` shows them: Appearance at the top and no Theme to
 * pick, since there is one.
 */
export const SettingsHiveOnly = createPreview({
  label: 'Settings, Hive only',
  render: () => (
    <ApiaryProvider connection={{ endpoint: LOCAL_ENDPOINT, schema: demoSchema }}>
      <HiveOnlySettings />
    </ApiaryProvider>
  ),
});

// Run: the script asks for a value, writes it to Env variables and logs. Click Preflight for the
// script and its Test button; the gear holds the request settings.
export const WithPreflight = createPreview({
  layout: 'fullscreen',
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
  layout: 'fullscreen',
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

// The Operations panel lists the collections; the response has a query plan, and the last button
// on its diagram is full screen. The Schema tab shows what the host says about each field.
export const WithCollectionsAndQueryPlan = createPreview({
  layout: 'fullscreen',
  label: 'With collections and a query plan',
  render: () => (
    <Framed
      defaults={{
        run: {
          response: JSON.stringify({
            data: { product: { upc: 'top-1', name: 'Oak side table', inStock: true } },
            extensions: { queryPlan: cartPlan },
          }),
          durationMs: 142,
          exchange: {
            status: 200,
            requestHeaders: { 'content-type': 'application/json' },
            responseHeaders: { 'content-type': 'application/graphql-response+json; charset=utf-8' },
          },
        },
      }}
      data={{
        collections: { list: collections },
        queryPlan: { help: { label: 'How to send query plans', href: '#' } },
        annotations,
        tags,
      }}
    >
      <Lab mode />
    </Framed>
  ),
});

const WithReadOnly = () => {
  const [first, ...rest] = collections;
  const kept = useKeptCollections(first ? [{ ...first, readOnly: true }, ...rest] : rest);
  return (
    <Framed defaults={{ panelTab: 'operations' }} data={{ collections: kept }}>
      <Lab mode />
    </Framed>
  );
};

/**
 * The first collection is read-only, as one from a server's config is: no menu on its heading, no
 * Delete on its operations, and it is not in the list Save offers. Open one of its operations and
 * it is a copy, saved nowhere. The collections after it are the person's own.
 */
export const ReadOnlyCollection = createPreview({
  layout: 'fullscreen',
  label: 'Read-only collection',
  render: () => <WithReadOnly />,
});

// Two tabs from a collection, one of them edited since: it carries a dot, its x asks before it
// closes, and Save is on. The other closes at once. Opened from a collection, so the store is made
// by hand: a seeded document has no collection to belong to.
const Saved = ({ viewOnly = false }: { viewOnly?: boolean }) => {
  // eslint-disable-next-line react/hook-use-state
  const [store] = useState(() => {
    const created = createApiaryStore({
      initialState: { endpoint: LOCAL_ENDPOINT, schema: demoSchema },
      data: {
        collections: viewOnly ? { list: collections } : { list: collections, onSave: () => {} },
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
    <div style={frame}>
      <ApiaryProvider store={store}>
        <Lab mode />
      </ApiaryProvider>
    </div>
  );
};

export const UnsavedChanges = createPreview({
  layout: 'fullscreen',
  label: 'Unsaved changes',
  render: () => <Saved />,
});

export const ViewOnly = createPreview({
  layout: 'fullscreen',
  label: 'View only',
  render: () => <Saved viewOnly />,
});

// A host with no endpoint: Live is disabled and every run is answered with made-up data.
export const NoEndpoint = createPreview({
  layout: 'fullscreen',
  label: 'No endpoint, mock only',
  render: () => (
    <Framed
      connection={{ endpoint: '' }}
      defaults={{ view: 'inline' }}
      data={{ permissions: { liveDisabled: true } }}
    >
      <Lab mode />
    </Framed>
  ),
});

// The Builder tab: the schema as a tree of fields to tick, beside the document.
export const BuilderTab = createPreview({
  layout: 'fullscreen',
  label: 'Builder tab',
  render: () => (
    <Framed defaults={{ view: 'panel', panelTab: 'builder' }}>
      <Lab mode />
    </Framed>
  ),
});

// A target that has published nothing: the Schema tab and Inline fields have no fields to list and
// say so.
export const NoSchema = createPreview({
  layout: 'fullscreen',
  label: 'No schema',
  render: () => (
    <Framed connection={{ schema: undefined }}>
      <Lab mode />
    </Framed>
  ),
});

// A gateway that sends its plan: the response has a Query plan tab, which fills on Run.
export const QueryPlanOnRun = createPreview({
  layout: 'fullscreen',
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

// Stands in for a host: reads `?share=` once, opens what it holds beside the open document and
// clears it, keeping history.state for foundry's router.
const SharedLab = ({ headers }: { headers: boolean }) => {
  // eslint-disable-next-line react/hook-use-state
  const [store] = useState(() =>
    createApiaryStore({ initialState: { endpoint: LOCAL_ENDPOINT, schema: demoSchema, query } }),
  );
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const shared = params.get('share');
    if (shared === null) return;
    params.delete('share');
    const search = params.size ? `?${params}` : '';
    window.history.replaceState(window.history.state, '', `${window.location.pathname}${search}`);
    void decodeSharedOperation(shared).then(operation => {
      if (operation) store.getState().openOperation(operation);
    });
  }, [store]);
  const url = (payload: string) => {
    const link = new URL(window.location.href);
    link.searchParams.set('share', payload);
    return link.toString();
  };

  return (
    <div style={frame}>
      <ApiaryProvider store={store}>
        <Lab mode end={<CopyLinkButton url={url} headers={headers} />} />
      </ApiaryProvider>
    </div>
  );
};

/**
 * Lab as a gateway serves it, with Copy link in the bar's tray. Copy a link, paste it in the address
 * bar, and it opens as a new document. With `headers`, add a header first: the button asks whether
 * the link carries it.
 */
export const ShareLink = createPreview({
  layout: 'fullscreen',
  label: 'Share link',
  controls: defineControls({ headers: { type: 'boolean', default: false } }),
  render: values => <SharedLab {...values} />,
});
