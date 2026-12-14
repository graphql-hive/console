import { useMemo, useState, type ReactElement } from 'react';
import { buildSchema } from 'graphql';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { LabBar, Workspace, type LabView } from '@graphql-hive/apiary/components';
import { ApiaryProvider, LOCAL_ENDPOINT } from '@graphql-hive/apiary/state';
import { PageFull } from '../../../components/layouts/page/page';
import { labCollections, labQuery, labSdl, labText, labVariables } from '../../../fixtures/lab';
import { FixtureShell } from '../../fixture-shell';

export const nav: NavPath = 'Screens/Target/Lab';

const views = ['browse', 'compose', 'classic'] as const;
const roles = ['editor', 'view only'] as const;
const endpoints = ['endpoint', 'none, mock only'] as const;
const schemas = ['loaded', 'none'] as const;

type Props = {
  /** The view the bar opens on. */
  view: LabView;
  /** View only can run saved operations and cannot save or change collections. */
  role: (typeof roles)[number];
  /** Without an endpoint Live is off and every run is answered with made-up data. */
  endpoint: (typeof endpoints)[number];
  schema: (typeof schemas)[number];
  /** The bar gets the Preflight switch and the way into the script. Off for a host without it. */
  preflight: boolean;
  /** The target's gateway can send its query plan, so the response gets a Query plan tab. */
  queryPlan?: boolean;
};

/** The page inside the provider: the bar in the layout's bar, the workspace filling the rest. */
function LabPage({ view: start, role, endpoint, preflight, queryPlan }: Props): ReactElement {
  const [view, setView] = useState<LabView>(start);
  const viewOnly = role === 'view only';
  const script = preflight ? { sharedWith: labText.preflightSharedWith } : undefined;

  return (
    <FixtureShell scope="target" startOn={{ section: 'Lab' }}>
      {({ toolbar }) => (
        <PageFull
          toolbar={toolbar}
          bar={
            <LabBar
              view={view}
              onViewChange={setView}
              mode={{ liveDisabled: endpoint !== 'endpoint' }}
              preflight={preflight}
            />
          }
        >
          <Workspace
            view={view}
            readOnly={viewOnly}
            queryPlan={
              queryPlan ? { help: { label: 'How to send query plans', href: '#' } } : undefined
            }
            preflight={script}
            operations={{ collections: labCollections, collectionsReadOnly: viewOnly }}
            note={viewOnly ? labText.viewOnly : undefined}
            save={
              viewOnly
                ? undefined
                : {
                    collections: labCollections.map(({ id, name }) => ({ id, name })),
                    note: labText.saveNote,
                    onSave: () => undefined,
                  }
            }
          />
        </PageFull>
      )}
    </FixtureShell>
  );
}

/** The screen with its own Apiary store, which a route would create once per target. */
export function Lab(props: Props): ReactElement {
  const schema = useMemo(() => buildSchema(labSdl), []);
  return (
    <ApiaryProvider
      persist={false}
      // Nothing is sent from a preview: runs are answered in the browser from the schema.
      endpoint={props.endpoint === 'endpoint' ? LOCAL_ENDPOINT : ''}
      schema={props.schema === 'loaded' ? schema : undefined}
      defaultQuery={labQuery}
      defaultVariables={labVariables}
      defaultPreflightScript={props.preflight ? labText.preflightScript : undefined}
    >
      <LabPage {...props} />
    </ApiaryProvider>
  );
}

/**
 * Figma's Screens / Target / Lab, on Page / Full: Apiary's LabBar in the layout's bar and its
 * Workspace filling the rest, so the PageToolbar sits at the end of the bar's row as on every
 * other page. Run works: with an endpoint the operation runs in the browser against the schema,
 * and without one Lab answers with made-up data. `view` is the view the bar opens on. `role` set
 * to view only takes Save away and says why. `schema` set to none is a target that has published
 * nothing yet.
 */
export const LabScreen = createPreview({
  layout: 'fullscreen',
  controls: defineControls({
    view: { type: 'radio', options: views, default: 'browse' },
    role: { type: 'radio', options: roles, default: 'editor' },
    endpoint: { type: 'radio', options: endpoints, default: 'endpoint' },
    schema: { type: 'radio', options: schemas, default: 'loaded' },
    preflight: { type: 'boolean', default: true },
    queryPlan: { type: 'boolean', default: false },
  }),
  render: values => <Lab key={Object.values(values).join(' ')} {...values} />,
});

const base: Props = {
  view: 'browse',
  role: 'editor',
  endpoint: 'endpoint',
  schema: 'loaded',
  preflight: true,
};

/** Compose: no schema panel, fields are ticked inside the document, and Operations opens the list. */
export const Compose = createPreview({
  layout: 'fullscreen',
  render: () => <Lab {...base} view="compose" />,
});

/** Classic: the schema as a tree beside the document. */
export const Classic = createPreview({
  layout: 'fullscreen',
  render: () => <Lab {...base} view="classic" />,
});

/** A role that can run operations and cannot save them: no Save, and a line that says why. */
export const ViewOnly = createPreview({
  layout: 'fullscreen',
  render: () => <Lab {...base} role="view only" />,
});

/** A target that has published nothing: Compose has no fields to list and says so. */
export const NoSchema = createPreview({
  layout: 'fullscreen',
  render: () => <Lab {...base} view="compose" schema="none" />,
});

/** No endpoint: Live is off and every run is answered with made-up data. */
export const MockOnly = createPreview({
  layout: 'fullscreen',
  render: () => <Lab {...base} endpoint="none, mock only" />,
});

/** A gateway that sends its plan: the response has a Query plan tab. Run to fill it. */
export const QueryPlan = createPreview({
  layout: 'fullscreen',
  render: () => <Lab {...base} queryPlan />,
});
