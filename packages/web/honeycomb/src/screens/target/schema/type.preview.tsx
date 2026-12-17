import { useState, type ComponentPropsWithoutRef, type ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { Banner, MenuEmptyState, ToastProvider } from '@graphql-hive/honeycomb-primitives';
import { Block } from '../../../components/blocks/block/block';
import { CoordinateUsage } from '../../../components/blocks/schema/coordinate-usage';
import { FederationTable } from '../../../components/blocks/schema/federation-table';
import { TypeDefinition } from '../../../components/blocks/schema/type-definition';
import { TypeFields } from '../../../components/blocks/schema/type-fields';
import { TypeHead } from '../../../components/blocks/schema/type-head';
import type { TypeIndexView } from '../../../components/blocks/schema/type-index';
import { StatGroup } from '../../../components/blocks/stat-group/stat-group';
import type { TableSort } from '../../../components/data/table/table';
import { Stack } from '../../../components/layouts/stack/stack';
import { toastLabels } from '../../../fixtures/labels';
import { Session, sessionControls, useAnswer, type SessionValues } from '../../../fixtures/nectar';
import { projectOverview } from '../../../fixtures/project-overview';
import {
  SchemaCoordinateDocument,
  toCoordinateUsage,
} from '../../../fixtures/queries/schema-explorer';
import { runResults, type RunResult } from '../../../fixtures/run-sheet';
import { schemaProjects, type SchemaProject } from '../../../fixtures/schema';
import {
  coordinateUsageLabels,
  federationTableLabels,
  fieldUsage,
  typeFieldEntry,
  typeFieldsLabels,
  typeNumbers,
  typePageText,
  typeUsage,
  type TypeField,
  type TypePage,
} from '../../../fixtures/schema-types';
import type { FixtureLink } from '../../fixture-shell';
import {
  fieldPasses as passes,
  SchemaFrame,
  schemaStatuses,
  type SchemaFrameState,
  type SchemaStatus,
} from './schema-frame';
import { runSheetKinds, useSchemaRun, type RunSheetKind } from './schema-run';

export const nav: NavPath = 'Screens/Target/Schema/Type';

const states = [
  'default',
  'no usage data',
  'no field-level metrics',
  'usage notices',
  'rule off',
  'no endpoint',
  'latest publish did not compose',
  'loading',
  'type not found',
  'couldn’t load',
  'types couldn’t load',
  'legacy v1',
] as const;

type State = (typeof states)[number];

type Props = {
  /** The type being read. */
  typeName: string;
  /** The selected row: `fullName`, or `reviews.after` for an argument. */
  selected?: string;
  state: State;
  /** The Status filter the page opens with. */
  status: SchemaStatus;
  /** The rail as one list, or grouped by kind. */
  view: TypeIndexView;
  /** Where a type's row goes. Without it a row calls `onTypePick`. */
  typeLink?: (name: string) => FixtureLink | undefined;
  onTypePick?: (name: string) => void;
  /** Where a row of the fields table goes: the page with that row selected, or with none. */
  selectLink: (selected: string | undefined) => FixtureLink;
  /** Back to the overview, from a type that isn't there. */
  onBrowse?: () => void;
  onOpenComposition?: () => void;
  onOpenSettings?: () => void;
  /** Monolith has no subgraphs or metadata. Stitching has services and no metadata. */
  project?: SchemaProject;
  /** What a run comes back with. Nothing is sent: it shows after a moment. */
  run?: RunResult;
  /** The run sheet the page opens with. */
  sheet?: RunSheetKind;
  /** Where View in SDL goes. */
  sdlLink?: (coordinate: string) => FixtureLink;
  /** Reference or SDL was picked in the bar. */
  onViewPick?: (view: 'reference' | 'sdl') => void;
};

const text = typePageText;
const dash = '–';

const sortValue = (field: TypeField, key: string): number | string =>
  key === 'name'
    ? field.name
    : key === 'resolved'
      ? (field.resolved ?? -1)
      : key === 'errors'
        ? (field.errorRate ?? -1)
        : key === 'clients'
          ? field.clients
          : field.requests;

type ContentProps = Omit<Props, 'status' | 'view' | 'typeLink' | 'onTypePick' | 'onViewPick'> & {
  frame: SchemaFrameState;
  descriptions: boolean;
  onDescriptionsChange: (on: boolean) => void;
};

function Content({
  typeName,
  selected,
  state,
  selectLink,
  onBrowse,
  onOpenComposition,
  onOpenSettings,
  project = 'federation',
  run = 'data',
  sheet,
  sdlLink,
  frame,
  descriptions,
  onDescriptionsChange,
}: ContentProps): ReactElement {
  const runs = useSchemaRun(run, sheet);
  const [retried, setRetried] = useState(false);
  const [showHidden, setShowHidden] = useState(false);
  const [sort, setSort] = useState<TableSort>({ key: 'requests', direction: 'desc' });
  const [ruleNotice, setRuleNotice] = useState(true);
  const [shownOperations, setShownOperations] = useState(5);
  const [shownClients, setShownClients] = useState(4);
  // An argument has no usage of its own to ask for, so its field's is shown.
  const asked = useAnswer(SchemaCoordinateDocument, {
    ...frame.asked,
    coordinate: selected ? `${typeName}.${selected.split('.')[0]}` : typeName,
  });
  const real = toCoordinateUsage(asked);

  const page: TypePage | undefined =
    state === 'type not found' ? undefined : frame.schema.pages[typeName];
  if (!page) {
    return (
      <MenuEmptyState
        icon="magnifying-glass"
        title={text.notFound.title(typeName)}
        action={{ label: text.notFound.action, onClick: () => onBrowse?.() }}
      >
        {text.notFound.text}
      </MenuEmptyState>
    );
  }
  if (state === 'couldn’t load' && !retried) {
    return (
      <MenuEmptyState
        icon="warning"
        title={text.failed.title(page.name)}
        action={{ label: text.failed.retry, onClick: () => setRetried(true) }}
      >
        {text.failed.text}
      </MenuEmptyState>
    );
  }

  const { filters } = frame;
  const loading = state === 'loading';
  const usage = state !== 'no usage data';
  const verdicts = usage && state !== 'rule off';
  const metrics = page.resolves && state !== 'no field-level metrics';
  const federated = project === 'federation';
  const labels = {
    ...typeFieldsLabels(page.rows),
    ...(project === 'stitching' ? { subgraph: text.service } : {}),
  };
  const listed = page.fields.filter(field => !field.hidden);
  const hiddenFields = page.fields.filter(field => field.hidden);

  const entry = (field: TypeField, parent?: TypeField) =>
    typeFieldEntry(field, parent, {
      usage,
      verdicts,
      selected,
      link: field.hidden ? undefined : selectLink,
    });

  const kept = listed.filter(
    field =>
      passes(field, undefined, filters) ||
      (field.args ?? []).some(arg => passes(arg, field, filters)),
  );
  const ordered = usage
    ? [...kept].sort((a, b) => {
        const [x, y] = [sortValue(a, sort.key), sortValue(b, sort.key)];
        const order = typeof x === 'string' ? x.localeCompare(String(y)) : x - Number(y);
        return sort.direction === 'asc' ? order : -order;
      })
    : kept;
  const rows = [...ordered, ...hiddenFields].flatMap(field => [
    entry(field),
    ...(field.args ?? [])
      // The Status filter keeps only the arguments that match. Any other filter keeps them all.
      .filter(arg => filters.status === 'all' || passes(arg, field, filters))
      .map(arg => entry(arg, field)),
  ]);
  const rowWord = labels.title.toLowerCase();
  const footer =
    kept.length < listed.length
      ? {
          text: text.hidden[filters.status === 'unused' ? 'unused' : 'other'](
            kept.length,
            listed.length,
            rowWord,
          ),
          action: {
            label:
              frame.filtered && filters.status === 'all' ? text.hidden.clearAll : text.hidden.clear,
            onClick: frame.clear,
          },
        }
      : undefined;

  // The numbers and the charts' shape come from the page; who asked is nectar's answer.
  const drawnReport = selected && usage ? fieldUsage(page, selected, metrics) : undefined;
  const fieldReport =
    drawnReport && real && drawnReport.stats
      ? {
          ...drawnReport,
          operations: real.operations,
          clients: real.clients,
          stats: drawnReport.stats.map(entry =>
            entry.label === 'Requests'
              ? { ...entry, change: dash }
              : entry.label === 'Clients'
                ? {
                    ...entry,
                    change: real.clients
                      .slice(0, 2)
                      .map(client => client.label)
                      .join(', '),
                  }
                : entry.label === 'Operations'
                  ? { ...entry, value: String(real.operations.length) }
                  : entry,
          ),
        }
      : drawnReport;
  const whole = { ...typeUsage(page), ...real };
  const blocked =
    state === 'no endpoint'
      ? {
          text: text.noEndpoint.text,
          link: { children: text.noEndpoint.link, onClick: () => onOpenSettings?.() },
        }
      : undefined;

  const fieldsNotice = !usage ? (
    <Banner link={text.notices.waiting.link}>{text.notices.waiting.text}</Banner>
  ) : state === 'rule off' && ruleNotice ? (
    <Banner
      link={text.notices.ruleOff.link}
      action={{ label: text.notices.ruleOff.action, onClick: () => onOpenSettings?.() }}
      dismiss={{ label: text.notices.ruleOff.dismiss, onClick: () => setRuleNotice(false) }}
    >
      {text.notices.ruleOff.text}
    </Banner>
  ) : undefined;

  return (
    <>
      <Stack gap={4}>
        {state === 'usage notices' ? (
          <>
            <Banner lead={text.notices.resolutions.lead}>{text.notices.resolutions.text}</Banner>
            <Banner lead={text.notices.subscriptions.lead} link={text.notices.subscriptions.link}>
              {text.notices.subscriptions.text}
            </Banner>
          </>
        ) : null}
        {state === 'latest publish did not compose' ? (
          <Banner
            tone="warning"
            link={{ label: text.notices.notComposed.link, onClick: () => onOpenComposition?.() }}
          >
            {text.notices.notComposed.text}
          </Banner>
        ) : null}
        <TypeHead
          overline={project === 'monolith' ? page.overline.split(' · ')[0]! : page.overline}
          subgraphs={project === 'monolith' ? [] : page.subgraphs}
          keyword={page.keyword}
          name={page.name}
          implements={page.implements}
          description={page.description}
          title={!usage ? page.titleNoUsage : verdicts ? page.title : page.titleRuleOff}
          loading={loading}
        />
        {state === 'legacy v1' ? (
          <Banner
            tone="warning"
            action={{
              label: projectOverview.legacy.action,
              onClick: () => onOpenComposition?.(),
            }}
          >
            {projectOverview.legacy.text}
          </Banner>
        ) : null}
      </Stack>
      <Stack gap={7}>
        <Block label={text.numbers(page.name)} loading={loading} skeleton="stat">
          <StatGroup
            // Nectar is asked for one period, so nothing says how the numbers moved.
            items={typeNumbers(page, usage).map(entry =>
              usage && (entry.label === 'Requests' || entry.label === 'Clients')
                ? { ...entry, change: dash, tone: undefined }
                : entry,
            )}
          />
        </Block>
        {page.kind === 'scalar' ? null : (
          <TypeFields
            labels={labels}
            fields={rows}
            metrics={metrics}
            metadata={page.resolves && federated}
            subgraphs={project !== 'monolith'}
            sort={usage ? sort : undefined}
            onSortChange={usage ? setSort : undefined}
            descriptions={
              page.fields.some(field => field.description)
                ? { on: descriptions, onChange: onDescriptionsChange }
                : undefined
            }
            inaccessible={
              hiddenFields.length > 0 ? { on: showHidden, onChange: setShowHidden } : undefined
            }
            notice={fieldsNotice}
            footer={footer}
            loading={loading}
          />
        )}
        {loading ? null : (
          <>
            {page.federation && federated ? (
              <Block label={text.federation(page.name)}>
                <FederationTable
                  labels={federationTableLabels(text.federation(page.name))}
                  rows={page.federation}
                />
              </Block>
            ) : null}
            {fieldReport ? (
              <CoordinateUsage
                labels={coordinateUsageLabels(fieldReport.coordinate)}
                summary={fieldReport.summary}
                action={
                  fieldReport.tryable && fieldReport.stats
                    ? {
                        label: text.tryField,
                        disabled: blocked !== undefined,
                        onClick: () => runs.tryField(fieldReport.coordinate),
                      }
                    : undefined
                }
                stats={fieldReport.stats}
                requestsChart={fieldReport.requestsChart}
                resolutionsChart={fieldReport.resolutionsChart}
                errorCodesChart={fieldReport.errorCodesChart}
                operations={
                  fieldReport.operations
                    ? { rows: fieldReport.operations, ...runs.operations, blocked }
                    : undefined
                }
                clients={fieldReport.clients ? { items: fieldReport.clients } : undefined}
                federation={federated ? fieldReport.federation : undefined}
                metadata={federated ? fieldReport.metadata : undefined}
                errorCodes={fieldReport.errorCodes}
              />
            ) : usage && !selected ? (
              <CoordinateUsage
                tray={false}
                labels={coordinateUsageLabels(page.name)}
                requestsChart={whole.requestsChart}
                operations={{
                  rows: whole.operations.slice(0, shownOperations),
                  ...runs.operations,
                  blocked,
                  more:
                    whole.operations.length > 3
                      ? {
                          text: text.showing(
                            Math.min(shownOperations, whole.operations.length),
                            whole.operations.length,
                          ),
                          action:
                            shownOperations < whole.operations.length
                              ? {
                                  label: text.showMore(
                                    Math.min(25, whole.operations.length - shownOperations),
                                  ),
                                  onClick: () => setShownOperations(shownOperations + 25),
                                }
                              : undefined,
                        }
                      : undefined,
                }}
                clients={{
                  items: whole.clients.slice(0, shownClients),
                  more:
                    whole.clients.length > 4
                      ? {
                          text: text.showing(
                            Math.min(shownClients, whole.clients.length),
                            whole.clients.length,
                          ),
                          action:
                            shownClients < whole.clients.length
                              ? {
                                  label: text.showMore(
                                    Math.min(25, whole.clients.length - shownClients),
                                  ),
                                  onClick: () => setShownClients(shownClients + 25),
                                }
                              : undefined,
                        }
                      : undefined,
                }}
              />
            ) : null}
            <TypeDefinition
              label={text.definition}
              code={page.sdl}
              link={{
                children: text.viewInSdl,
                ...(sdlLink?.(
                  selected && !selected.includes('.') ? `${page.name}.${selected}` : page.name,
                ) ?? {
                  href: '#sdl',
                  onClick: event => event.preventDefault(),
                }),
              }}
            />
          </>
        )}
      </Stack>
      {runs.sheet}
    </>
  );
}

export function Type({
  typeName,
  status,
  view,
  typeLink,
  onTypePick,
  onViewPick,
  ...content
}: Props): ReactElement {
  // Show descriptions is remembered from type to type.
  const [descriptions, setDescriptions] = useState(false);
  const { state } = content;
  return (
    <SchemaFrame
      status={status}
      view={view}
      loading={state === 'loading'}
      typesFailed={state === 'types couldn’t load'}
      noUsage={state === 'no usage data'}
      current={typeName}
      typeLink={typeLink}
      onTypePick={onTypePick}
      project={content.project}
      onViewPick={onViewPick}
    >
      {frame => (
        <Content
          key={typeName}
          typeName={typeName}
          frame={frame}
          descriptions={descriptions}
          onDescriptionsChange={setDescriptions}
          {...content}
        />
      )}
    </SchemaFrame>
  );
}

type SelectAnchorProps = ComponentPropsWithoutRef<'a'> & { onSelect: () => void };

/** A row's link outside a router: it selects the row and leaves the address alone. */
function SelectAnchor({ onSelect, children, ...props }: SelectAnchorProps): ReactElement {
  return (
    <a
      {...props}
      onClick={event => {
        event.preventDefault();
        onSelect();
      }}
    >
      {children}
    </a>
  );
}

const selections = ['none', 'field', 'argument'] as const;

// One type of each kind in nectar's storefront schema, and the row each opens on.
const sceneTypes = ['User', 'Actor', 'PaymentResult', 'OrderStatus', 'PlaceOrderInput', 'DateTime'];
const selection: Record<string, { field?: string; argument?: string }> = {
  User: { field: 'fullName', argument: 'reviews.after' },
  Actor: { field: 'avatarUrl' },
  PaymentResult: { field: 'PaymentDeclined' },
  OrderStatus: { field: 'SHIPPED' },
  PlaceOrderInput: { field: 'items' },
  DateTime: {},
};

type Values = {
  type: string;
  selected: (typeof selections)[number];
  state: State;
  status: SchemaStatus;
  view: TypeIndexView;
  project: SchemaProject;
  run: RunResult;
  sheet: 'none' | RunSheetKind;
};

/** The screen outside a router: it holds the type and the selected row itself. */
export function SchemaType({ type, selected: start, sheet, ...values }: Values): ReactElement {
  const drawn = selection[type] ?? {};
  const [typeName, setTypeName] = useState(type);
  const [selected, setSelected] = useState(
    start === 'none'
      ? undefined
      : start === 'argument'
        ? (drawn.argument ?? drawn.field)
        : drawn.field,
  );
  return (
    <ToastProvider labels={toastLabels}>
      <Type
        {...values}
        sheet={sheet === 'none' ? undefined : sheet}
        typeName={typeName}
        selected={selected}
        onTypePick={name => {
          setTypeName(name);
          setSelected(undefined);
        }}
        selectLink={id => ({
          href: `#${id ?? ''}`,
          render: <SelectAnchor onSelect={() => setSelected(id)} />,
        })}
      />
    </ToastProvider>
  );
}

/**
 * Figma's Screen / Schema / Type page, on Page / Rail, for every kind of type, on nectar's
 * storefront schema. `type` is one type of each kind; the rail opens the page of any other.
 * `selected` is the row the usage report is about: none shows the whole type's usage. The filters
 * hide rows of the fields table, and the footer says how many. Nothing is sent when an operation
 * runs: Run shows `run` under the button after a moment, Run… and Try this field open the sheet,
 * and `sheet` opens one of the four to start with. `project` is the kind of project the target is
 * in. View in SDL goes to the SDL view in the Router flow. Show more's loading isn't drawn.
 */
export const SchemaTypeScreen = createPreview({
  layout: 'fullscreen',
  controls: defineControls({
    type: { type: 'radio', options: sceneTypes, default: 'User' },
    selected: { type: 'radio', options: selections, default: 'field' },
    state: { type: 'radio', options: states, default: 'default' },
    status: { type: 'radio', options: schemaStatuses, default: 'all' },
    view: { type: 'radio', options: ['list', 'grouped'], default: 'list' },
    project: { type: 'radio', options: schemaProjects, default: 'federation' },
    run: { type: 'radio', options: runResults, default: 'data' },
    sheet: { type: 'radio', options: ['none', ...runSheetKinds], default: 'none' },
    ...sessionControls,
  }),
  render: ({ viewAs, reset, ...values }: Values & SessionValues) => (
    <Session viewAs={viewAs} reset={reset}>
      <SchemaType
        key={`${values.type} ${values.selected} ${values.state} ${values.status} ${values.view} ${values.project} ${values.sheet}`}
        {...values}
      />
    </Session>
  ),
});
