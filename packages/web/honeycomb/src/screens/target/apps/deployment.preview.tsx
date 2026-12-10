import { useState, type ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { Banner } from '@graphql-hive/honeycomb-primitives';
import { AppOperationDetail } from '../../../components/blocks/apps/app-operation-detail';
import { FactsBlock } from '../../../components/blocks/facts-block/facts-block';
import { Table, type TableColumn } from '../../../components/data/table/table';
import { FilterMenu } from '../../../components/filters/filter-menu/filter-menu';
import { FilterPanel } from '../../../components/filters/filter-panel/filter-panel';
import { FilterRow, type FilterChipProps } from '../../../components/filters/filter-row/filter-row';
import { AppCommandForm } from '../../../components/forms/app-command-form/app-command-form';
import { ControlsRow } from '../../../components/layouts/controls-row/controls-row';
import { PageHead } from '../../../components/layouts/page-head/page-head';
import { PageWide } from '../../../components/layouts/page/page';
import { Stack } from '../../../components/layouts/stack/stack';
import {
  appDeploymentPage,
  appDeploymentText,
  appOperationLine,
  appOperations,
  appOperationsMatching,
  noAppOperationsFilters,
  type AppOperation,
  type AppOperationsFilters,
} from '../../../fixtures/app-deployment';
import { clearLabel, filterRowLabels } from '../../../fixtures/labels';
import { FixtureShell, type FixtureLink } from '../../fixture-shell';

export const nav: NavPath = 'Screens/Target/Apps/Deployment';

const states = [
  'default',
  'operation open',
  'pending',
  'retired',
  'never used',
  'unused',
  'opened from a check',
  'nothing matches',
  'no operations',
  'not found',
  'loading',
  'couldn’t load',
] as const;
const forms = ['closed', 'open'] as const;

type Props = {
  state: (typeof states)[number];
  /** Whether the Publish or Retire form under the action starts open. */
  form?: (typeof forms)[number];
  /** The deployment, as a router has it in the address. Without them the state picks one. */
  app?: string;
  version?: string;
  /** The filters. With `onFiltersChange` the host holds them, as a router does in the address. */
  filters?: AppOperationsFilters;
  onFiltersChange?: (filters: AppOperationsFilters) => void;
  backLink?: FixtureLink;
  rulesLink?: FixtureLink;
  /** Where an operation's Insights link goes, by its name. */
  insightsLink?: (operation: string) => FixtureLink;
};

const text = appDeploymentText;
const step = 10;
const shell = { scope: 'target', startOn: { section: 'Apps', page: 'Apps' } } as const;

// The deployment each of Figma's frames draws.
const drawn: Partial<Record<Props['state'], [app: string, version: string]>> = {
  pending: ['admin', '1.5.0'],
  'no operations': ['admin', '1.5.0'],
  retired: ['web-app', '4.10.0'],
  'never used': ['checkout-widget', '0.9.0'],
  unused: ['android', '2.6.0'],
};

const startFilters = (state: Props['state']): AppOperationsFilters =>
  state === 'opened from a check'
    ? { ...noAppOperationsFilters, field: 'User.fullName' }
    : state === 'nothing matches'
      ? { ...noAppOperationsFilters, operation: 'wishlist' }
      : noAppOperationsFilters;

const columns: TableColumn<AppOperation>[] = [
  {
    key: 'operation',
    header: text.columns.operation,
    kind: 'operation',
    width: 240,
    operation: row => ({ hash: row.kind, name: row.name }),
  },
  {
    key: 'hash',
    header: text.columns.hash,
    width: 140,
    font: 'code',
    tone: 'secondary',
    value: row => row.hash,
  },
  {
    key: 'document',
    header: text.columns.document,
    font: 'code',
    tone: 'tertiary',
    value: row => appOperationLine(row.document),
  },
];

export function AppDeployment({
  state,
  form = 'closed',
  app,
  version,
  filters: given,
  onFiltersChange,
  backLink,
  rulesLink,
  insightsLink,
}: Props): ReactElement {
  const [own, setOwn] = useState(() => startFilters(state));
  const filters = onFiltersChange ? (given ?? noAppOperationsFilters) : own;
  const change = onFiltersChange ?? setOwn;
  const [menuOpen, setMenuOpen] = useState(false);
  const [formOpen, setFormOpen] = useState(form === 'open');
  const [copied, setCopied] = useState(false);
  const [shown, setShown] = useState(step);
  const [open, setOpen] = useState(state === 'operation open' ? '6b1f3c09ad77' : undefined);
  const [retried, setRetried] = useState(false);
  const set = (next: Partial<AppOperationsFilters>) => {
    change({ ...filters, ...next });
    setShown(step);
  };

  const [drawnApp, drawnVersion] = drawn[state] ?? ['web-app', '4.12.0'];
  const page =
    state === 'not found' ? undefined : appDeploymentPage(app ?? drawnApp, version ?? drawnVersion);
  const back = { children: text.back, href: '#', ...backLink };

  if (!page) {
    return (
      <FixtureShell {...shell}>
        {({ toolbar }) => (
          <PageWide
            toolbar={toolbar}
            head={
              <PageHead
                back={back}
                overline={text.notFound.overline}
                title={text.notFound.title}
                lede={text.notFound.lede}
              />
            }
          >
            {null}
          </PageWide>
        )}
      </FixtureShell>
    );
  }

  const { row, name } = page;
  const loading = state === 'loading';
  const failed = state === 'couldn’t load' && !retried;
  if (failed) {
    return (
      <FixtureShell {...shell}>
        {({ toolbar }) => (
          <PageWide
            toolbar={toolbar}
            head={<PageHead back={back} overline={page.overline} title={text.couldntLoad} />}
          >
            <Banner tone="danger" action={{ label: text.retry, onClick: () => setRetried(true) }}>
              {text.couldntLoad}
            </Banner>
          </PageWide>
        )}
      </FixtureShell>
    );
  }

  const empty = state === 'no operations';
  const all = empty ? [] : appOperations(row.operations);
  const filtered = filters.field !== '' || filters.operation !== '';
  const rows = appOperationsMatching(all, filters);
  const more = Math.min(step, rows.length - shown);

  const verb =
    row.status === 'pending' ? 'publish' : row.status === 'active' ? 'retire' : undefined;
  const lines = verb ? text[verb].lines(row) : [];
  const action =
    verb && !loading
      ? {
          label: text[verb].action,
          form: {
            label: text[verb].title(name),
            open: formOpen,
            onOpenChange: setFormOpen,
            content: (
              <AppCommandForm
                command={lines}
                copy={{
                  label: copied ? text.copied : text.copy,
                  onClick: () => {
                    void navigator.clipboard?.writeText(lines.join('\n'));
                    setCopied(true);
                    setTimeout(() => setCopied(false), 1500);
                  },
                }}
                note={
                  verb === 'publish'
                    ? text.publish.note
                    : text.retire.note(page.retire?.answer ?? 'yes', page.retire?.refused)
                }
                labels={{
                  title: text[verb].title(name),
                  description: text[verb].description,
                  command: text.command,
                }}
              />
            ),
          },
        }
      : undefined;

  const panel = (key: keyof AppOperationsFilters) => (
    <FilterPanel
      kind="text"
      label={text.filters[key]}
      placeholder={text.filters[key]}
      clearLabel={clearLabel}
      value={filters[key]}
      onValueChange={value => set({ [key]: value })}
    />
  );
  const icons = { field: 'textbox', operation: 'code' } as const;
  const chips: FilterChipProps[] = (['field', 'operation'] as const)
    .filter(key => filters[key] !== '')
    .map(key => ({
      id: key,
      name: text.filters[key],
      icon: icons[key],
      value: filters[key],
      onRemove: () => set({ [key]: '' }),
      panel: { content: panel(key) },
    }));

  const byField = filters.field !== '' && filters.operation === '';

  return (
    <FixtureShell {...shell} action={action}>
      {({ toolbar }) => (
        <PageWide
          toolbar={toolbar}
          head={
            <PageHead
              back={back}
              overline={page.overline}
              title={
                empty
                  ? text.noOperations.title(name)
                  : byField
                    ? text.fromCheck.title(rows.length, all.length, name, filters.field)
                    : page.title
              }
              lede={empty ? text.noOperations.lede : byField ? text.fromCheck.lede : page.lede}
              loading={loading}
            />
          }
          aside={
            <>
              <FactsBlock
                state={loading ? 'loading' : 'default'}
                facts={
                  empty
                    ? page.facts.map(fact =>
                        fact.label === 'Operations' ? { ...fact, value: '0' } : fact,
                      )
                    : page.facts
                }
                labels={{ title: text.about }}
              />
              {page.retire && !loading ? (
                <FactsBlock
                  facts={page.retire.facts}
                  link={{ children: text.rules, href: '#', ...rulesLink }}
                  labels={{ title: text.canRetire }}
                />
              ) : null}
            </>
          }
        >
          <Stack gap={4}>
            {empty ? null : (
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
                          items={(['field', 'operation'] as const).map(key => ({
                            id: key,
                            label: text.filters[key],
                            icon: icons[key],
                            panel: panel(key),
                          }))}
                        />
                      ),
                    }}
                    filters={chips}
                  />
                }
              />
            )}
            <Table
              label={text.operations}
              loading={loading ? step : undefined}
              columns={columns}
              rows={rows.slice(0, shown)}
              rowKey={operation => operation.hash}
              onRowToggle={operation =>
                setOpen(open === operation.hash ? undefined : operation.hash)
              }
              rowDetail={operation =>
                open === operation.hash ? (
                  <AppOperationDetail
                    document={operation.document}
                    links={[
                      {
                        id: 'insights',
                        children: text.insights(operation.name),
                        href: '#',
                        ...insightsLink?.(operation.name),
                      },
                      { id: 'lab', children: text.lab, href: '#' },
                    ]}
                  />
                ) : undefined
              }
              empty={
                filtered
                  ? {
                      message: text.nothingMatches,
                      action: { label: text.clear, onClick: () => change(noAppOperationsFilters) },
                    }
                  : { message: text.noOperations.empty }
              }
              footer={
                loading || filtered || rows.length === 0
                  ? undefined
                  : {
                      text: text.showing(Math.min(shown, rows.length), rows.length),
                      action:
                        more > 0
                          ? { label: text.loadMore, onClick: () => setShown(shown + more) }
                          : undefined,
                    }
              }
            />
          </Stack>
        </PageWide>
      )}
    </FixtureShell>
  );
}

/**
 * Figma's Screen / App deployment, on Page / Wide with the 301 aside: one version of an app and
 * the operations it can send, beside what it is and whether the app rules would let it be retired.
 * A row opens its document. Retire, or Publish on a pending deployment, opens the CLI command
 * under the action; a retired deployment has neither.
 */
export const AppDeploymentScreen = createPreview({
  layout: 'fullscreen',
  controls: defineControls({
    state: { type: 'select', options: states, default: 'default' },
    form: { type: 'radio', options: forms, default: 'closed' },
  }),
  render: values => <AppDeployment key={`${values.state}-${values.form}`} {...values} />,
});
