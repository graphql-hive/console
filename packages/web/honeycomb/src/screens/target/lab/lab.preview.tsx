import { useMemo, useRef, type ReactElement } from 'react';
import { buildSchema } from 'graphql';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { LabBar, Workspace, type LabPanelTab, type LabView } from '@graphql-hive/apiary/components';
import { ApiaryProvider, LOCAL_ENDPOINT } from '@graphql-hive/apiary/state';
import { ToastProvider, useToast } from '@graphql-hive/honeycomb-primitives';
import { NoAccessBlock } from '../../../components/blocks/no-access-block/no-access-block';
import { PageFull, PageWide } from '../../../components/layouts/page/page';
import { labText } from '../../../fixtures/lab';
import { toastLabels } from '../../../fixtures/labels';
import { nectar, send, Session, sessionControls, useAnswer } from '../../../fixtures/nectar';
import {
  LabAccessDocument,
  LabDocument,
  labPeriod,
  saveLabOperation,
  toLabCollections,
  toLabFieldNotes,
  UpdatePreflightScriptDocument,
} from '../../../fixtures/queries/lab';
import { FixtureShell, useScreenPlace } from '../../fixture-shell';

export const nav: NavPath = 'Screens/Target/Lab';

const views = ['panel', 'inline'] as const;
const panelTabs = ['schema', 'builder', 'operations'] as const;
const accesses = ['editor', 'view only'] as const;
const endpoints = ['endpoint', 'none, mock only'] as const;
const schemas = ['loaded', 'none'] as const;

type Props = {
  /** The view the bar opens on. */
  view: LabView;
  /** The side panel's tab it opens on. */
  panelTab: LabPanelTab;
  /** View only can run saved operations and cannot save or change collections. */
  access: (typeof accesses)[number];
  /** Without an endpoint Live is off and every run is answered with made-up data. */
  endpoint: (typeof endpoints)[number];
  schema: (typeof schemas)[number];
  /** The bar gets the way into the preflight script. Off for a host without it. */
  preflight: boolean;
  /** The target's gateway can send its query plan, so the response gets a Query plan tab. */
  queryPlan?: boolean;
};

/**
 * The screen with its own Apiary store, which a route would create once per target. The bar and
 * the workspace read the view, collections and permissions from the provider. The schema,
 * the saved operations, the preflight script and each field's requests are the target's in nectar,
 * and Save and the script are sent there.
 */
function Lab({
  view,
  panelTab,
  access,
  endpoint,
  schema: published,
  preflight,
  queryPlan,
}: Props): ReactElement {
  const toasts = useToast();
  const { organization, project, target, shell } = useScreenPlace('target');
  const selector = { organizationSlug: organization, projectSlug: project, targetSlug: target };
  const noAccess =
    useAnswer(LabAccessDocument, { selector })?.target?.viewerCanViewLaboratory === false;
  const data = useAnswer(LabDocument, { selector, period: labPeriod(nectar.now) });
  const sdl = data?.lab?.schema;
  const labSchema = useMemo(
    () => (sdl ? buildSchema(sdl, { assumeValidSDL: true }) : undefined),
    [sdl],
  );
  const labCollections = toLabCollections(data?.target);
  const labFieldNotes = useMemo(() => toLabFieldNotes(data?.target), [data?.target]);
  const opensOn = labCollections[0]?.operations[0];
  const viewOnly = access === 'view only' || data?.target?.viewerCanModifyLaboratory === false;
  const scriptViewOnly = viewOnly || data?.target?.viewerCanModifyPreflightScript === false;
  const scriptRefused = useRef<string | undefined>(undefined);

  const saveScript = (sourceCode: string) => {
    const refused = send(UpdatePreflightScriptDocument, { input: { selector, sourceCode } });
    if (refused && refused !== scriptRefused.current) {
      toasts.add({ tone: 'danger', title: refused });
    }
    scriptRefused.current = refused;
  };

  // The shell stays mounted while the workspace under it starts over for another target.
  return (
    <FixtureShell scope="target" startOn={{ section: 'Lab' }} {...shell}>
      {({ toolbar }) =>
        noAccess ? (
          <PageWide toolbar={toolbar}>
            <NoAccessBlock labels={labText.noAccess} />
          </PageWide>
        ) : (
          <ApiaryProvider
            key={`${organization}/${project}/${target}`}
            // Nothing is sent from a preview: runs are answered in the browser from the schema.
            connection={{
              endpoint: endpoint === 'endpoint' ? LOCAL_ENDPOINT : '',
              schema: published === 'loaded' ? labSchema : undefined,
            }}
            defaults={{
              query: opensOn?.query,
              variables: opensOn?.variables,
              view,
              panelTab,
              preflightScript: preflight ? data?.target?.preflightScript?.sourceCode : undefined,
            }}
            onChange={{ preflightScript: preflight && !scriptViewOnly ? saveScript : undefined }}
            data={{
              annotations: labFieldNotes,
              collections: {
                list: labCollections,
                note: labText.saveNote,
                onSave: viewOnly
                  ? undefined
                  : saved => {
                      const answer = saveLabOperation(selector, saved);
                      return answer.refused
                        ? Promise.reject(new Error(answer.refused))
                        : Promise.resolve({ operationId: answer.operationId });
                    },
              },
              preflight: preflight
                ? {
                    sharedWith: target,
                    readOnly: scriptViewOnly ? labText.preflightViewOnly : undefined,
                  }
                : undefined,
              queryPlan: queryPlan
                ? { help: { label: 'How to send query plans', href: '#' } }
                : undefined,
              permissions: {
                readOnly: viewOnly,
                collectionsReadOnly: viewOnly,
                liveDisabled: endpoint !== 'endpoint',
                note: viewOnly ? labText.viewOnly : undefined,
              },
            }}
          >
            <PageFull toolbar={toolbar} bar={<LabBar mode />}>
              <Workspace />
            </PageFull>
          </ApiaryProvider>
        )
      }
    </FixtureShell>
  );
}

/**
 * Figma's Screens / Target / Lab, on Page / Full: Apiary's LabBar in the layout's bar and its
 * Workspace filling the rest, so the PageToolbar sits at the end of the bar's row as on every
 * other page. The schema, collections, script and field requests are the target's in nectar, and
 * Save and the script are sent there. Run works: with an endpoint the operation runs in the browser
 * against the schema, and without one Lab answers with made-up data. `view` is the view the bar opens on, and `panelTab` the side panel's tab. `access` set
 * to view only takes Save away and says why. `schema` set to none is a target that has published
 * nothing yet.
 */
export const LabScreen = createPreview({
  layout: 'fullscreen',
  controls: defineControls({
    view: { type: 'radio', options: views, default: 'panel' },
    panelTab: { type: 'radio', options: panelTabs, default: 'schema' },
    access: { type: 'radio', options: accesses, default: 'editor' },
    endpoint: { type: 'radio', options: endpoints, default: 'endpoint' },
    schema: { type: 'radio', options: schemas, default: 'loaded' },
    preflight: { type: 'boolean', default: true },
    queryPlan: { type: 'boolean', default: false },
    ...sessionControls,
  }),
  render: ({ viewAs, reset, ...values }) => (
    <Session viewAs={viewAs} reset={reset}>
      <ToastProvider labels={toastLabels}>
        <Lab key={Object.values(values).join(' ')} {...values} />
      </ToastProvider>
    </Session>
  ),
});

const drawn = (props: Props) => (
  <ToastProvider labels={toastLabels}>
    <Lab {...props} />
  </ToastProvider>
);

const base: Props = {
  view: 'panel',
  panelTab: 'schema',
  access: 'editor',
  endpoint: 'endpoint',
  schema: 'loaded',
  preflight: true,
};

/** Inline fields: no side panel, fields are ticked inside the document, and Operations opens the list. */
export const InlineFields = createPreview({
  layout: 'fullscreen',
  render: () => drawn({ ...base, view: 'inline' }),
});

/** The Builder tab: the schema as a tree of fields to tick, beside the document. */
export const BuilderTab = createPreview({
  layout: 'fullscreen',
  render: () => drawn({ ...base, panelTab: 'builder' }),
});

/** The Operations tab: the saved operations by collection, beside the document. */
export const OperationsTab = createPreview({
  layout: 'fullscreen',
  render: () => drawn({ ...base, panelTab: 'operations' }),
});

/** A role that can run operations and cannot save them: no Save, and a line that says why. */
export const ViewOnly = createPreview({
  layout: 'fullscreen',
  render: () => drawn({ ...base, access: 'view only' }),
});

/** A target that has published nothing: Inline fields has no fields to list and says so. */
export const NoSchema = createPreview({
  layout: 'fullscreen',
  render: () => drawn({ ...base, view: 'inline', schema: 'none' }),
});

/** No endpoint: Live is off and every run is answered with made-up data. */
export const MockOnly = createPreview({
  layout: 'fullscreen',
  render: () => drawn({ ...base, endpoint: 'none, mock only' }),
});

/** A gateway that sends its plan: the response has a Query plan tab. Run to fill it. */
export const QueryPlan = createPreview({
  layout: 'fullscreen',
  render: () => drawn({ ...base, queryPlan: true }),
});
