import { useState, type ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { CodeBlock, useCopied } from '@graphql-hive/honeycomb-primitives';
import { TableBlock } from '../../../components/blocks/table-block/table-block';
import type { TableColumn } from '../../../components/data/table/table';
import { FilterMenu } from '../../../components/filters/filter-menu/filter-menu';
import { FilterPanel } from '../../../components/filters/filter-panel/filter-panel';
import { FilterRow, type FilterChipProps } from '../../../components/filters/filter-row/filter-row';
import { ControlsRow } from '../../../components/layouts/controls-row/controls-row';
import { EmptyState } from '../../../components/layouts/empty-state/empty-state';
import { PageHead } from '../../../components/layouts/page-head/page-head';
import { PageWide } from '../../../components/layouts/page/page';
import {
  appsFiltered,
  appsMatching,
  appStatus,
  appsText,
  noAppsFilters,
  type AppDeploymentRow,
  type AppsFilters,
} from '../../../fixtures/apps';
import { clearLabel, filterRowLabels, tableBlockLabels } from '../../../fixtures/labels';
import { Session, sessionControls } from '../../../fixtures/nectar';
import { useAppDeployments } from '../../../fixtures/queries/apps';
import { FixtureShell, useScreenPlace, type FixtureLink } from '../../fixture-shell';

export const nav: NavPath = 'Screens/Target/Apps/Apps';

const states = [
  'default',
  'not used',
  'nothing matches',
  'none yet',
  'no schema yet',
  'loading',
  'couldn’t load',
] as const;

type Props = {
  state: (typeof states)[number];
  /** The filters. With `onFiltersChange` the host holds them, as a router does in the address. */
  filters?: AppsFilters;
  onFiltersChange?: (filters: AppsFilters) => void;
  /** Where a row goes, by its app and version. */
  deploymentLink?: (app: string, version: string) => FixtureLink;
  /** Publish a schema, on a target that has none. */
  onPublishSchema?: () => void;
};

const text = appsText;
const step = 12;

const quiet = (
  key: 'created' | 'published' | 'lastUsed',
  width: number,
): TableColumn<AppDeploymentRow> => ({
  key,
  header: text.columns[key],
  width,
  font: 'interface',
  tone: 'secondary',
  value: row => row[key],
});

const columns: TableColumn<AppDeploymentRow>[] = [
  {
    key: 'app',
    header: text.columns.app,
    width: 'minmax(10rem, 280fr)',
    font: 'code',
    value: row => row.app,
  },
  {
    key: 'version',
    header: text.columns.version,
    width: 130,
    font: 'code',
    value: row => row.version,
  },
  { key: 'status', header: text.columns.status, width: 180, kind: 'status', status: appStatus },
  { ...quiet('created', 130), sortable: true },
  quiet('published', 120),
  quiet('lastUsed', 120),
  {
    key: 'operations',
    header: text.columns.operations,
    align: 'end',
    width: 100,
    font: 'code',
    tone: 'secondary',
    value: row => String(row.operations),
  },
];

// Figma's filtered frames: the unused deployments, and an app name no active one has.
const startFilters = (state: Props['state']): AppsFilters =>
  state === 'not used'
    ? { ...noAppsFilters, unused: true }
    : state === 'nothing matches'
      ? { ...noAppsFilters, app: 'watch', status: ['active'] }
      : noAppsFilters;

export function Apps({
  state,
  filters: given,
  onFiltersChange,
  deploymentLink,
  onPublishSchema,
}: Props): ReactElement {
  const { organization, project, target, shell: place } = useScreenPlace('target');
  const asked = useAppDeployments({
    organizationSlug: organization,
    projectSlug: project,
    targetSlug: target,
  });
  const [own, setOwn] = useState(() => startFilters(state));
  const filters = onFiltersChange ? (given ?? noAppsFilters) : own;
  const change = onFiltersChange ?? setOwn;
  const [menuOpen, setMenuOpen] = useState(false);
  const [shown, setShown] = useState(step);
  const [retried, setRetried] = useState(false);
  const [copied, markCopied] = useCopied(1500);
  const set = (next: Partial<AppsFilters>) => {
    change({ ...filters, ...next });
    setShown(step);
  };

  const shell = {
    scope: 'target',
    ...place,
    startOn: { section: 'Apps', page: 'Apps' },
  } as const;
  const found = asked.target !== undefined;
  const settled = state === 'default' && found;

  if (state === 'no schema yet' || (settled && !asked.target?.latestSchemaVersion)) {
    return (
      <FixtureShell {...shell}>
        {({ toolbar }) => (
          <PageWide toolbar={toolbar}>
            <EmptyState
              size="page"
              title={text.noSchema.titleFor(target)}
              secondaryAction={{
                label: text.noSchema.action,
                onClick: onPublishSchema ?? (() => undefined),
              }}
            >
              {text.noSchema.text}
            </EmptyState>
          </PageWide>
        )}
      </FixtureShell>
    );
  }
  if (state === 'none yet' || (settled && asked.rows.length === 0)) {
    const lines = text.empty.commandFor(`${organization}/${project}/${target}`);
    const command = lines.join('\n');
    return (
      <FixtureShell {...shell}>
        {({ toolbar }) => (
          <PageWide toolbar={toolbar}>
            <EmptyState
              size="page"
              title={text.empty.title}
              docsLink={{ label: text.docs, href: '#' }}
              setUpWidth="wide"
              setUp={
                <CodeBlock
                  fileName={text.empty.fileName}
                  lines={lines}
                  copy={{
                    label: copied ? text.empty.copied : text.empty.copy,
                    onClick: () => {
                      void navigator.clipboard?.writeText(command);
                      markCopied(true);
                    },
                  }}
                />
              }
            >
              {text.empty.text}
            </EmptyState>
          </PageWide>
        )}
      </FixtureShell>
    );
  }

  const loading = state === 'loading';
  // A target nectar doesn't have shows as one that couldn't be loaded.
  const failed = (state === 'couldn’t load' && !retried) || (!found && !loading);
  const rows = appsMatching(filters, asked.rows);
  const active = asked.rows.filter(row => row.status === 'active');
  const more = Math.min(step, rows.length - shown);
  const onlyActive = filters.status.length === 1 && filters.status[0] === 'active';

  const appPanel = (
    <FilterPanel
      kind="text"
      label={text.filters.app}
      placeholder={text.filters.app}
      clearLabel={clearLabel}
      value={filters.app}
      onValueChange={app => set({ app })}
    />
  );
  const statusPanel = (
    <FilterPanel
      kind="items"
      label={text.filters.status}
      options={text.statuses}
      empty={text.nothingListed}
      value={filters.status}
      onValueChange={status => set({ status })}
    />
  );
  const chips: FilterChipProps[] = [
    ...(filters.unused
      ? [
          {
            id: 'unused',
            name: text.filters.usage,
            icon: 'clock-counter-clockwise' as const,
            value: text.filters.unused,
            onRemove: () => set({ unused: false }),
          },
        ]
      : []),
    ...(filters.app === ''
      ? []
      : [
          {
            id: 'app',
            name: text.filters.app,
            value: filters.app,
            onRemove: () => set({ app: '' }),
            panel: { content: appPanel },
          },
        ]),
    ...(filters.status.length === 0
      ? []
      : [
          {
            id: 'status',
            name: text.filters.status,
            icon: 'check-circle' as const,
            value:
              filters.status.length === 1
                ? (text.statuses.find(option => option.value === filters.status[0])?.label ??
                  filters.status[0]!)
                : text.manyStatuses(filters.status.length),
            onRemove: () => set({ status: [] }),
            panel: { content: statusPanel },
          },
        ]),
  ];

  return (
    <FixtureShell {...shell}>
      {({ toolbar }) => (
        <PageWide
          toolbar={toolbar}
          head={
            failed ? (
              <PageHead titleKind="name" title={text.name} lede={text.couldntLoad} />
            ) : (
              <PageHead
                title={text.headFor(active.length, active.filter(row => row.unused).length)}
                lede={text.lede}
                docsLink={{ href: '#', children: text.docs }}
                loading={loading}
              />
            )
          }
          bar={
            <ControlsRow
              leading={
                <FilterRow
                  labels={filterRowLabels}
                  menu={{
                    kind: 'menu',
                    open: menuOpen,
                    onOpenChange: setMenuOpen,
                    content: (
                      <FilterMenu
                        label={filterRowLabels.row}
                        items={[
                          { id: 'app', label: text.filters.app, panel: appPanel },
                          { id: 'status', label: text.filters.status, panel: statusPanel },
                          {
                            type: 'toggle',
                            id: 'unused',
                            label: text.filters.unused,
                            checked: filters.unused,
                            onCheckedChange: unused => set({ unused }),
                          },
                        ]}
                      />
                    ),
                  }}
                  filters={chips}
                />
              }
            />
          }
        >
          <TableBlock
            variant="panel"
            state={loading ? 'loading' : failed ? 'error' : 'populated'}
            loadingRows={10}
            density="comfortable"
            columns={columns}
            sort={{ key: 'created', direction: 'desc' }}
            rows={rows.slice(0, shown)}
            rowKey={row => row.id}
            rowHref={row => deploymentLink?.(row.app, row.version).href ?? '#'}
            rowRender={row => deploymentLink?.(row.app, row.version).render}
            empty={{
              message: onlyActive ? text.nothingMatches : text.nothingMatchesAny,
              action: appsFiltered(filters)
                ? { label: text.clear, onClick: () => change(noAppsFilters) }
                : undefined,
            }}
            tableFooter={
              loading || rows.length === 0
                ? undefined
                : {
                    text: text.showing(Math.min(shown, rows.length), rows.length),
                    action:
                      more > 0
                        ? { label: text.loadMore, onClick: () => setShown(shown + more) }
                        : undefined,
                  }
            }
            labels={tableBlockLabels(text.block)}
            onRetry={() => setRetried(true)}
          />
        </PageWide>
      )}
    </FixtureShell>
  );
}

/**
 * Figma's Screen / Apps, on Page / Wide: every app deployment nectar has on the target, newest
 * first. App, Status and Not used narrow the table, and a row opens its deployment. A target with
 * no deployments shows the CLI command that creates one, and a target with no schema says to
 * publish one first: storefront-api's other targets show the first, the Navigator gets there.
 */
export const AppsScreen = createPreview({
  layout: 'fullscreen',
  controls: defineControls({
    state: { type: 'select', options: states, default: 'default' },
    ...sessionControls,
  }),
  render: ({ state, ...session }) => (
    <Session {...session}>
      <Apps key={state} state={state} />
    </Session>
  ),
});
