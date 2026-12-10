import { useState, type MouseEvent, type ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { Banner, SegmentedControl } from '@graphql-hive/honeycomb-primitives';
import { Block } from '../../../components/blocks/block/block';
import {
  TypeIndex,
  type TypeIndexEntry,
  type TypeIndexView,
} from '../../../components/blocks/schema/type-index';
import { StatGroup } from '../../../components/blocks/stat-group/stat-group';
import { Table } from '../../../components/data/table/table';
import {
  DateRangeMenu,
  type DateRangeText,
} from '../../../components/filters/date-range-menu/date-range-menu';
import {
  FilterMenu,
  type FilterMenuEntry,
} from '../../../components/filters/filter-menu/filter-menu';
import { FilterPanel } from '../../../components/filters/filter-panel/filter-panel';
import { FilterRow, type FilterChipProps } from '../../../components/filters/filter-row/filter-row';
import { MenuEmptyState } from '../../../components/floating/menu/menu-panel';
import { ToastProvider } from '../../../components/floating/toast/toast';
import { ControlsRow } from '../../../components/layouts/controls-row/controls-row';
import { EmptyState } from '../../../components/layouts/empty-state/empty-state';
import { PageHead } from '../../../components/layouts/page-head/page-head';
import { PageRail } from '../../../components/layouts/page/page';
import { Stack } from '../../../components/layouts/stack/stack';
import {
  oldestDay,
  rangeErrors,
  rangeLabel,
  rangesFor,
  toDateText,
  toDay,
  today,
} from '../../../fixtures/dates';
import {
  clearLabel,
  dateRangeCalendarLabels,
  dateRangeMenuLabels,
  filterRowLabels,
  toastLabels,
} from '../../../fixtures/labels';
import { formatCount } from '../../../fixtures/operations';
import { projectOverview } from '../../../fixtures/project-overview';
import {
  schemaDeprecatedFields,
  schemaKindGroups,
  schemaKindWord,
  schemaMetadata,
  schemaNumbers,
  schemaNumbersClean,
  schemaOverview,
  schemaSortOptions,
  schemaStatusOptions,
  schemaSubgraphOptions,
  schemaTypeCount,
  schemaTypes,
  schemaUnusedFields,
  schemaUnusedPreview,
  typeIndexLabels,
  type SchemaType,
} from '../../../fixtures/schema';
import { fieldColumns, type FieldRow } from '../../../fixtures/tables';
import { FixtureShell, type FixtureLink } from '../../fixture-shell';

export const nav: NavPath = 'Screens/Target/Schema/Overview';

const states = [
  'default',
  'nothing to flag',
  'no types match',
  'no schema published',
  'no composed schema',
  'loading',
  'couldn’t load',
  'types couldn’t load',
  'legacy v1',
] as const;

const statuses = ['all', 'unused', 'deprecated'] as const;

type Status = (typeof statuses)[number];

type Values = {
  state: (typeof states)[number];
  /** The Status filter the page opens with. */
  status: Status;
  /** The rail as one list, or grouped by kind. */
  view: TypeIndexView;
};

type Props = Values & {
  /** Where a type's row goes. Without it a row only marks itself as the one being read. */
  typeLink?: (name: string) => FixtureLink | undefined;
  onOpenComposition?: () => void;
};

type Filters = {
  fields: string[];
  subgraphs: string[];
  metadata: Record<string, string[]>;
  status: Status;
  range: DateRangeText;
};

const text = schemaOverview;
const week: DateRangeText = { from: 'now-7d', to: 'now' };
const none: Filters = { fields: [], subgraphs: [], metadata: {}, status: 'all', range: week };
const mostRequests = 1_850_000;

const typeOf = (field: FieldRow) => field.name.split('.')[0]!;
const flagged = { unused: schemaUnusedFields, deprecated: schemaDeprecatedFields };
const knownFields = [...schemaUnusedFields, ...schemaDeprecatedFields];

const summary = (picked: readonly string[], many: string) =>
  picked.length === 1 ? picked[0]! : `${picked.length} ${many}`;

const search = (placeholder: string) => ({ label: placeholder, placeholder, clearLabel });

/** How many of a type's fields the Status filter keeps. */
const matching = (type: SchemaType, status: Status) =>
  status === 'all' ? 0 : flagged[status].filter(field => typeOf(field) === type.name).length;

function narrow(filters: Filters): SchemaType[] {
  const metadata = Object.entries(filters.metadata).filter(([, values]) => values.length > 0);
  return schemaTypes.filter(
    type =>
      (filters.status === 'all' || matching(type, filters.status) > 0) &&
      (filters.fields.length === 0 ||
        knownFields.some(
          field =>
            typeOf(field) === type.name &&
            filters.fields.some(entry =>
              field.name.split('.')[1]!.toLowerCase().includes(entry.toLowerCase()),
            ),
        )) &&
      (filters.subgraphs.length === 0 ||
        type.subgraphs.some(subgraph => filters.subgraphs.includes(subgraph))) &&
      (metadata.length === 0 ||
        metadata.some(([name, values]) =>
          type.metadata?.[name]?.some(value => values.includes(value)),
        )),
  );
}

export function Overview({
  state,
  status,
  view: startView,
  typeLink,
  onOpenComposition,
}: Props): ReactElement {
  const [filters, setFilters] = useState<Filters>({
    ...none,
    status,
    fields: state === 'no types match' ? ['legacyTotals'] : [],
  });
  const [menuOpen, setMenuOpen] = useState(false);
  const [dateOpen, setDateOpen] = useState(false);
  const [rangeQuery, setRangeQuery] = useState('');
  const [sort, setSort] = useState('highest');
  const [view, setView] = useState(startView);
  const [collapsed, setCollapsed] = useState(['interface', 'input', 'enum', 'union', 'scalar']);
  const [reading, setReading] = useState('');
  const [retried, setRetried] = useState(false);
  const [typesRetried, setTypesRetried] = useState(false);

  const set = (next: Partial<Filters>) => setFilters({ ...filters, ...next });
  const noSchema = state === 'no schema published' || state === 'no composed schema';
  const loading = state === 'loading';
  const failed = state === 'couldn’t load' && !retried;
  const typesFailed = state === 'types couldn’t load' && !typesRetried;
  const clean = state === 'nothing to flag';
  const metadataValues = Object.entries(filters.metadata).flatMap(([name, values]) =>
    values.map(value => `${name}: ${value}`),
  );
  const filtered =
    filters.status !== 'all' ||
    filters.fields.length + filters.subgraphs.length + metadataValues.length > 0;

  const types = noSchema ? [] : narrow(filters);
  const byStatus = filters.status !== 'all';
  const amount = (type: SchemaType) => (byStatus ? matching(type, filters.status) : type.requests);
  const sorted = [...types].sort((a, b) =>
    sort === 'alphabetical' ? a.name.localeCompare(b.name) : amount(b) - amount(a),
  );

  // Until the type page has an address, a row marks itself as the one being read.
  const open = (name: string) => (event: MouseEvent) => {
    event.preventDefault();
    setReading(name);
  };
  const entry = (type: SchemaType): TypeIndexEntry => {
    const kept = matching(type, filters.status);
    return {
      name: type.name,
      kind: schemaKindWord[type.kind],
      value: byStatus ? text.of(kept, type.fields) : formatCount(type.requests),
      share: byStatus ? kept / type.fields : Math.max(0.03, type.requests / mostRequests),
      current: reading === type.name,
      ...(typeLink?.(type.name) ?? { href: `#${type.name}`, onClick: open(type.name) }),
    };
  };
  const items = sorted.map(entry);
  const groups = schemaKindGroups
    .map(group => {
      const inGroup = sorted.filter(type => type.kind === group.id);
      return {
        id: group.id,
        label: group.label,
        count: filtered ? inGroup.length : group.count,
        items: inGroup.map(entry),
      };
    })
    .filter(group => !filtered || group.items.length > 0);

  const typePanel = (
    <FilterPanel
      kind="single"
      label={text.filters.type.list}
      options={[...schemaTypes]
        .sort((a, b) => b.requests - a.requests)
        .map(type => ({ value: type.name, label: type.name }))}
      search={search(text.filters.type.search)}
      empty={text.filters.type.empty}
      value={reading}
      onValueChange={name => {
        setReading(name);
        setMenuOpen(false);
      }}
    />
  );
  const fieldPanel = (
    <FilterPanel
      kind="list"
      label={text.filters.field.label}
      placeholder={text.filters.field.placeholder}
      clearLabel={clearLabel}
      labels={text.filters.fieldLabels}
      value={filters.fields}
      onValueChange={fields => set({ fields })}
    />
  );
  const subgraphPanel = (
    <FilterPanel
      kind="items"
      label={text.filters.subgraph.list}
      options={schemaSubgraphOptions}
      search={search(text.filters.subgraph.search)}
      note={text.filters.subgraph.note}
      empty={text.filters.subgraph.empty}
      value={filters.subgraphs}
      onValueChange={subgraphs => set({ subgraphs })}
    />
  );
  const statusPanel = (
    <FilterPanel
      kind="single"
      label={text.filters.status.list}
      options={schemaStatusOptions}
      empty={text.filters.status.empty}
      value={filters.status}
      onValueChange={value => set({ status: value as Status })}
    />
  );
  const datePanel = (
    <DateRangeMenu
      labels={dateRangeMenuLabels}
      value={filters.range}
      onValueChange={range => {
        set({ range });
        setDateOpen(false);
        setMenuOpen(false);
      }}
      options={rangesFor(rangeQuery)}
      search={{
        ...search(text.filters.rangeSearch),
        value: rangeQuery,
        onValueChange: setRangeQuery,
      }}
      empty={text.filters.rangeEmpty}
      note={text.filters.rangeNote}
      validate={rangeErrors}
      calendar={{
        labels: dateRangeCalendarLabels,
        min: oldestDay,
        max: today,
        toDay,
        toText: toDateText,
      }}
    />
  );

  const menu: FilterMenuEntry[] = [
    {
      id: 'date',
      label: text.filters.date,
      icon: 'calendar-blank',
      value: rangeLabel(filters.range),
      panel: datePanel,
    },
    { type: 'divider' },
    { id: 'type', label: text.filters.type.label, icon: 'brackets-curly', panel: typePanel },
    { id: 'field', label: text.filters.field.label, icon: 'textbox', panel: fieldPanel },
    { id: 'subgraph', label: text.filters.subgraph.label, icon: 'package', panel: subgraphPanel },
    {
      type: 'nested',
      id: 'metadata',
      label: text.filters.metadata.label,
      icon: 'bookmark-simple',
      items: Object.entries(schemaMetadata).map(([name, options]) => ({
        id: name,
        label: name,
        panel: (
          <FilterPanel
            kind="items"
            label={name}
            options={options}
            search={search(text.filters.metadata.search)}
            note={text.filters.metadata.note}
            empty={text.filters.metadata.empty}
            value={filters.metadata[name] ?? []}
            onValueChange={values => set({ metadata: { ...filters.metadata, [name]: values } })}
          />
        ),
      })),
    },
    { id: 'status', label: text.filters.status.label, icon: 'check-circle', panel: statusPanel },
  ];

  const chips: FilterChipProps[] = [
    {
      id: 'date',
      name: text.filters.date,
      icon: 'calendar-blank',
      value: rangeLabel(filters.range),
      panel: { open: dateOpen, onOpenChange: setDateOpen, content: datePanel },
    },
    ...(filters.fields.length > 0
      ? [
          {
            id: 'field',
            name: text.filters.field.label,
            value: summary(filters.fields, text.filters.field.many),
            onRemove: () => set({ fields: [] }),
            panel: { content: fieldPanel },
          },
        ]
      : []),
    ...(filters.subgraphs.length > 0
      ? [
          {
            id: 'subgraph',
            name: text.filters.subgraph.label,
            value: summary(filters.subgraphs, text.filters.subgraph.many),
            onRemove: () => set({ subgraphs: [] }),
            panel: { content: subgraphPanel },
          },
        ]
      : []),
    ...(metadataValues.length > 0
      ? [
          {
            id: 'metadata',
            name: text.filters.metadata.label,
            value: summary(metadataValues, text.filters.metadata.many),
            onRemove: () => set({ metadata: {} }),
          },
        ]
      : []),
    ...(byStatus
      ? [
          {
            id: 'status',
            name: text.filters.status.label,
            value: schemaStatusOptions.find(option => option.value === filters.status)!.label,
            onRemove: () => set({ status: 'all' }),
            panel: { content: statusPanel },
          },
        ]
      : []),
  ];

  const head = text.heads[clean ? 'clean' : filters.status];
  const noMatch = !noSchema && !loading && types.length === 0;
  const fieldsTable = (label: string, kind: 'unused' | 'deprecated', rows: readonly FieldRow[]) => (
    <Table
      label={label}
      density="compact"
      columns={fieldColumns(kind)}
      rows={rows}
      rowKey={row => row.name}
    />
  );
  const stillCalled = schemaDeprecatedFields.filter(field => field.requests !== 'unused');

  return (
    <FixtureShell scope="target" startOn={{ section: 'Schema', page: 'Schema' }}>
      {({ toolbar }) => (
        <PageRail
          toolbar={toolbar}
          bar={
            <ControlsRow
              leading={
                <FilterRow
                  labels={filterRowLabels}
                  menu={{
                    kind: 'menu',
                    open: menuOpen,
                    onOpenChange: setMenuOpen,
                    content: <FilterMenu label={filterRowLabels.row} items={menu} />,
                  }}
                  filters={chips}
                />
              }
              trailing={
                // SDL is a page of its own. Until it has one, the control stays on Reference.
                <SegmentedControl
                  aria-label={text.views.label}
                  value="reference"
                  options={[
                    { value: 'reference', label: text.views.reference },
                    { value: 'sdl', label: text.views.sdl },
                  ]}
                />
              }
            />
          }
          rail={
            <TypeIndex
              labels={typeIndexLabels}
              count={
                loading || (byStatus && types.length > 0)
                  ? undefined
                  : text.count(filtered || noSchema ? types.length : schemaTypeCount)
              }
              summary={
                byStatus && types.length > 0
                  ? text.summary[filters.status as 'unused' | 'deprecated'](types.length)
                  : undefined
              }
              sort={{ value: sort, onValueChange: setSort, options: schemaSortOptions }}
              view={view}
              onViewChange={setView}
              items={items}
              groups={groups}
              collapsed={collapsed}
              onCollapsedChange={setCollapsed}
              loading={loading}
              error={
                typesFailed
                  ? {
                      title: text.failed.typesTitle,
                      description: text.failed.text,
                      action: { label: text.failed.retry, onClick: () => setTypesRetried(true) },
                    }
                  : undefined
              }
            />
          }
        >
          {state === 'no schema published' ? (
            <EmptyState title={text.noSchema.title} docsLink={text.noSchema.docsLink}>
              {text.noSchema.text}
            </EmptyState>
          ) : state === 'no composed schema' ? (
            <EmptyState title={text.notComposed.title}>{text.notComposed.text}</EmptyState>
          ) : failed ? (
            <MenuEmptyState
              icon="warning"
              title={text.failed.title}
              action={{ label: text.failed.retry, onClick: () => setRetried(true) }}
            >
              {text.failed.text}
            </MenuEmptyState>
          ) : noMatch ? (
            <MenuEmptyState
              icon="funnel-simple"
              title={text.noMatch.title}
              action={{
                label: text.noMatch.action,
                onClick: () => setFilters({ ...none, range: filters.range }),
              }}
            >
              {text.noMatch.text}
            </MenuEmptyState>
          ) : (
            <>
              <Stack gap={4}>
                <PageHead
                  overline={text.overline}
                  title={head.title}
                  lede={head.lede}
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
              <Stack gap={6}>
                <Block variant="tray" label={text.numbers} loading={loading} skeleton="stat">
                  <StatGroup items={clean ? schemaNumbersClean : schemaNumbers} />
                </Block>
                {filters.status === 'unused' ? (
                  <Block label={text.unused.title}>
                    {fieldsTable(text.unused.title, 'unused', schemaUnusedFields)}
                  </Block>
                ) : filters.status === 'deprecated' ? (
                  <Block label={text.deprecated.all}>
                    {fieldsTable(text.deprecated.all, 'deprecated', schemaDeprecatedFields)}
                  </Block>
                ) : clean ? null : (
                  <>
                    <Block
                      label={text.unused.title}
                      link={
                        loading
                          ? undefined
                          : {
                              children: text.unused.seeAll(schemaUnusedFields.length),
                              href: '#unused',
                              onClick: event => {
                                event.preventDefault();
                                set({ status: 'unused' });
                              },
                            }
                      }
                      loading={loading}
                    >
                      {fieldsTable(text.unused.title, 'unused', schemaUnusedPreview)}
                    </Block>
                    <Block
                      variant="panel"
                      label={text.deprecated.title}
                      link={
                        loading
                          ? undefined
                          : {
                              children: text.deprecated.seeAll(schemaDeprecatedFields.length),
                              href: '#deprecated',
                              onClick: event => {
                                event.preventDefault();
                                set({ status: 'deprecated' });
                              },
                            }
                      }
                      loading={loading}
                    >
                      {fieldsTable(text.deprecated.title, 'deprecated', stillCalled.slice(0, 4))}
                    </Block>
                  </>
                )}
              </Stack>
            </>
          )}
        </PageRail>
      )}
    </FixtureShell>
  );
}

export function SchemaOverview(props: Props): ReactElement {
  return (
    <ToastProvider labels={toastLabels}>
      <Overview {...props} />
    </ToastProvider>
  );
}

/**
 * Figma's Screen / Schema / Overview, on Page / Rail: the filter row and Reference or SDL in the
 * bar, the type index in the rail, and a headline over the schema's numbers and its unused and
 * deprecated fields. `status` is the Status filter the page opens with; See all sets it too.
 * Field, Subgraph and Metadata narrow the rail and leave the content as it is, which Figma doesn't
 * draw. `nothing to flag` and `loading` aren't drawn either. Rows and the Type filter mark a type
 * as the one being read until the type page exists, and SDL does nothing yet.
 */
export const SchemaOverviewScreen = createPreview({
  layout: 'fullscreen',
  controls: defineControls({
    state: { type: 'radio', options: states, default: 'default' },
    status: { type: 'radio', options: statuses, default: 'all' },
    view: { type: 'radio', options: ['list', 'grouped'], default: 'list' },
  }),
  render: values => (
    <SchemaOverview key={`${values.state} ${values.status} ${values.view}`} {...values} />
  ),
});
