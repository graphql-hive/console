import { useMemo, useState, type MouseEvent, type ReactElement, type ReactNode } from 'react';
import { SegmentedControl } from '@graphql-hive/honeycomb-primitives';
import {
  TypeIndex,
  type TypeIndexEntry,
  type TypeIndexView,
} from '../../../components/blocks/schema/type-index';
import type { DateRangeText } from '../../../components/filters/date-range-menu/date-range-menu';
import {
  FilterMenu,
  type FilterMenuEntry,
} from '../../../components/filters/filter-menu/filter-menu';
import { FilterPanel } from '../../../components/filters/filter-panel/filter-panel';
import { FilterRow, type FilterChipProps } from '../../../components/filters/filter-row/filter-row';
import { ControlsRow } from '../../../components/layouts/controls-row/controls-row';
import { PageRail, PageWide } from '../../../components/layouts/page/page';
import { rangeLabel } from '../../../fixtures/dates';
import { clearLabel, filterRowLabels } from '../../../fixtures/labels';
import { nectar, useAnswer } from '../../../fixtures/nectar';
import { formatCount } from '../../../fixtures/operations';
import {
  periodOf,
  SchemaExplorerDocument,
  toSchemaIndex,
  type SchemaIndex,
} from '../../../fixtures/queries/schema-explorer';
import {
  schemaKindWord,
  schemaOverview,
  schemaSortOptions,
  schemaStatusOptions,
  typeIndexLabels,
  type SchemaProject,
  type SchemaType,
} from '../../../fixtures/schema';
import type { TypeField } from '../../../fixtures/schema-types';
import type { FieldRow } from '../../../fixtures/tables';
import { FixtureDateMenu } from '../../date-chip';
import { FixtureShell, useScreenPlace, type FixtureLink } from '../../fixture-shell';

export const schemaStatuses = ['all', 'unused', 'deprecated'] as const;

export type SchemaStatus = (typeof schemaStatuses)[number];

export type SchemaFilters = {
  fields: string[];
  subgraphs: string[];
  metadata: Record<string, string[]>;
  status: SchemaStatus;
  range: DateRangeText;
};

/** What the filter row holds, for the page under it. */
export type SchemaFrameState = {
  filters: SchemaFilters;
  set: (next: Partial<SchemaFilters>) => void;
  /** Removes every filter that can be cleared. The date range stays. */
  clear: () => void;
  /** Any filter but the date range is on. */
  filtered: boolean;
  /** The types the filters keep. */
  types: readonly SchemaType[];
  /** The target's latest composed schema, with usage in the date range, from nectar. */
  schema: SchemaIndex;
  /** The date range in words, for a headline: "the last 7 days". */
  rangeWords: string;
  /** What a page under the frame asks nectar with: the target and the date range. */
  asked: {
    target: { bySelector: { organizationSlug: string; projectSlug: string; targetSlug: string } };
    period: { from: string; to: string };
  };
};

export type SchemaFrameProps = {
  /** The Status filter the page opens with. */
  status: SchemaStatus;
  /** The Field filter the page opens with. */
  fields?: string[];
  /** The rail as one list, or grouped by kind. */
  view: TypeIndexView;
  /** Nothing is published, or nothing composed: the rail is empty. */
  noSchema?: boolean;
  loading?: boolean;
  /** Only the list of types failed. */
  typesFailed?: boolean;
  /**
   * The target reports no traffic: the rail is alphabetical, with no numbers, and Status can't be
   * Unused.
   */
  noUsage?: boolean;
  /** The type being read. Without it the frame keeps track of the row that was picked. */
  current?: string;
  /** Where a type's row goes. Without it a row calls `onTypePick`. */
  typeLink?: (name: string) => FixtureLink | undefined;
  /** A type was picked in the rail or in the Type filter. */
  onTypePick?: (name: string) => void;
  /** Monolith has no Subgraph and Metadata filters. Stitching has Service and no Metadata. */
  project?: SchemaProject;
  /** Reference or SDL was picked. Without it the control stays where it is. */
  onViewPick?: (view: 'reference' | 'sdl') => void;
  /**
   * The SDL view, on Page / Wide: no rail, the page's head over the bar, and the Schema filter
   * that picks whose SDL is read.
   */
  sdl?: {
    head: (frame: SchemaFrameState) => ReactNode;
    schema?: {
      value: string;
      onValueChange: (value: string) => void;
      options: readonly { value: string; label: string }[];
    };
  };
  children: (frame: SchemaFrameState) => ReactNode;
};

const text = schemaOverview;
const week: DateRangeText = { from: 'now-7d', to: 'now' };
export const noSchemaFilters: SchemaFilters = {
  fields: [],
  subgraphs: [],
  metadata: {},
  status: 'all',
  range: week,
};

/** The subgraphs of the schema of the place the screen is in, for a page that needs them outside the frame. */
export function useSchemaSubgraphs(): string[] {
  const place = useScreenPlace('target');
  const asked = useAnswer(SchemaExplorerDocument, {
    target: {
      bySelector: {
        organizationSlug: place.organization,
        projectSlug: place.project,
        targetSlug: place.target,
      },
    },
    period: periodOf(week, nectar.now),
  });
  return asked?.target?.latestValidSchemaVersion?.explorer?.subgraphNames ?? [];
}

/** Whether a field or an argument passes the filters on its own. */
export function fieldPasses(
  field: TypeField,
  parent: TypeField | undefined,
  filters: SchemaFilters,
): boolean {
  const own = parent ?? field;
  const metadata = Object.entries(filters.metadata).flatMap(([name, values]) =>
    values.map(value => `${name}: ${value}`),
  );
  return (
    (filters.status === 'all' ||
      (filters.status === 'unused' ? field.requests === 0 : field.deprecated === true)) &&
    (filters.fields.length === 0 ||
      filters.fields.some(entry => field.name.toLowerCase().includes(entry.toLowerCase()))) &&
    (filters.subgraphs.length === 0 ||
      (own.subgraphs ?? []).some(subgraph => filters.subgraphs.includes(subgraph))) &&
    (metadata.length === 0 || (own.metadata ?? []).some(pair => metadata.includes(pair)))
  );
}

const fieldTypeOf = (field: FieldRow) => field.name.split('.')[0]!;

const summary = (picked: readonly string[], many: string) =>
  picked.length === 1 ? picked[0]! : `${picked.length} ${many}`;

const search = (placeholder: string) => ({ label: placeholder, placeholder, clearLabel });

/** How many of a type's fields the Status filter keeps. */
const matchingFields = (schema: SchemaIndex, type: SchemaType, status: SchemaStatus) =>
  status === 'all' ? 0 : schema[status].filter(field => fieldTypeOf(field) === type.name).length;

function narrow(schema: SchemaIndex, filters: SchemaFilters): SchemaType[] {
  const metadata = Object.entries(filters.metadata).filter(([, values]) => values.length > 0);
  return schema.types.filter(
    type =>
      (filters.status === 'all' || matchingFields(schema, type, filters.status) > 0) &&
      (filters.fields.length === 0 ||
        (schema.pages[type.name]?.fields ?? []).some(field =>
          filters.fields.some(entry => field.name.toLowerCase().includes(entry.toLowerCase())),
        )) &&
      (filters.subgraphs.length === 0 ||
        type.subgraphs.some(subgraph => filters.subgraphs.includes(subgraph))) &&
      (metadata.length === 0 ||
        metadata.some(([name, values]) =>
          type.metadata?.[name]?.some(value => values.includes(value)),
        )),
  );
}

/**
 * What every Schema page shares: the filter row and Reference or SDL in the bar, and on Page / Rail
 * the type index in the rail. The page under them reads the filters from `children`. With `sdl`
 * it is the SDL view's frame instead, on Page / Wide.
 */
export function SchemaFrame({
  status,
  fields: startFields = [],
  view: startView,
  noSchema = false,
  loading = false,
  typesFailed: typesFailedProp = false,
  noUsage = false,
  current,
  typeLink,
  onTypePick,
  project = 'federation',
  onViewPick,
  sdl,
  children,
}: SchemaFrameProps): ReactElement {
  const [filters, setFilters] = useState<SchemaFilters>({
    ...noSchemaFilters,
    status: noUsage && status === 'unused' ? 'all' : status,
    fields: startFields,
  });
  const [menuOpen, setMenuOpen] = useState(false);
  const [dateOpen, setDateOpen] = useState(false);
  const [sort, setSort] = useState(noUsage ? 'alphabetical' : 'highest');
  const [view, setView] = useState(startView);
  const [collapsed, setCollapsed] = useState(['interface', 'input', 'enum', 'union', 'scalar']);
  const [picked, setPicked] = useState('');
  const [typesRetried, setTypesRetried] = useState(false);
  const [schemaOpen, setSchemaOpen] = useState(false);
  const group = project === 'stitching' ? text.filters.service : text.filters.subgraph;

  const set = (next: Partial<SchemaFilters>) => setFilters({ ...filters, ...next });
  const typesFailed = typesFailedProp && !typesRetried;
  const metadataValues = Object.entries(filters.metadata).flatMap(([name, values]) =>
    values.map(value => `${name}: ${value}`),
  );
  const filtered =
    filters.status !== 'all' ||
    filters.fields.length + filters.subgraphs.length + metadataValues.length > 0;

  const place = useScreenPlace('target');
  const target = {
    bySelector: {
      organizationSlug: place.organization,
      projectSlug: place.project,
      targetSlug: place.target,
    },
  };
  const period = periodOf(filters.range, nectar.now);
  const asked = useAnswer(SchemaExplorerDocument, { target, period });
  const label = rangeLabel(filters.range);
  const rangeWords = label.startsWith('Last ') ? `the ${label.toLowerCase()}` : label;
  const schema = useMemo(() => toSchemaIndex(asked, nectar.now, rangeWords), [asked, rangeWords]);

  const types = noSchema ? [] : narrow(schema, filters);
  const byStatus = filters.status !== 'all';
  const amount = (type: SchemaType) =>
    byStatus ? matchingFields(schema, type, filters.status) : type.requests;
  const sorted = [...types].sort((a, b) =>
    sort === 'alphabetical' ? a.name.localeCompare(b.name) : amount(b) - amount(a),
  );

  const pick = onTypePick ?? setPicked;
  const reading = current ?? picked;
  const open = (name: string) => (event: MouseEvent) => {
    event.preventDefault();
    pick(name);
  };
  const entry = (type: SchemaType): TypeIndexEntry => {
    const kept = matchingFields(schema, type, filters.status);
    return {
      name: type.name,
      kind: schemaKindWord[type.kind],
      ...(byStatus
        ? { value: text.of(kept, type.fields), share: kept / type.fields }
        : noUsage
          ? {}
          : {
              value: formatCount(type.requests),
              share: Math.max(0.03, type.requests / schema.mostRequests),
            }),
      current: reading === type.name,
      ...(typeLink?.(type.name) ?? { href: `#${type.name}`, onClick: open(type.name) }),
    };
  };
  const items = sorted.map(entry);
  const groups = schema.kindGroups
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
      options={[...schema.types]
        .sort((a, b) => b.requests - a.requests)
        .map(type => ({ value: type.name, label: type.name }))}
      search={search(text.filters.type.search)}
      empty={text.filters.type.empty}
      value={reading}
      onValueChange={name => {
        pick(name);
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
      label={group.list}
      options={schema.subgraphOptions}
      search={search(group.search)}
      note={group.note}
      empty={group.empty}
      value={filters.subgraphs}
      onValueChange={subgraphs => set({ subgraphs })}
    />
  );
  const statusPanel = (
    <FilterPanel
      kind="single"
      label={text.filters.status.list}
      options={
        noUsage
          ? schemaStatusOptions.map(option => ({ ...option, disabled: option.value === 'unused' }))
          : schemaStatusOptions
      }
      note={noUsage ? text.filters.status.noUsage : undefined}
      empty={text.filters.status.empty}
      value={filters.status}
      onValueChange={value => set({ status: value as SchemaStatus })}
    />
  );
  const datePanel = (
    <FixtureDateMenu
      value={filters.range}
      onValueChange={range => {
        set({ range });
        setDateOpen(false);
        setMenuOpen(false);
      }}
    />
  );

  const metadataOptions: Record<string, { value: string; label: string }[]> = {};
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
    ...(project === 'monolith'
      ? []
      : [{ id: 'subgraph', label: group.label, icon: 'package' as const, panel: subgraphPanel }]),
    // Nectar's subgraphs carry no metadata, so the Metadata filter has nothing to offer yet.
    ...(project === 'federation' && Object.keys(metadataOptions).length > 0
      ? [
          {
            type: 'nested' as const,
            id: 'metadata',
            label: text.filters.metadata.label,
            icon: 'bookmark-simple' as const,
            items: Object.entries(metadataOptions).map(([name, options]) => ({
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
                  onValueChange={values =>
                    set({ metadata: { ...filters.metadata, [name]: values } })
                  }
                />
              ),
            })),
          },
        ]
      : []),
    { id: 'status', label: text.filters.status.label, icon: 'check-circle', panel: statusPanel },
  ];

  const schemaChip: FilterChipProps[] = sdl?.schema
    ? [
        {
          id: 'schema',
          name: text.filters.schema.label,
          value:
            sdl.schema.options.find(option => option.value === sdl.schema!.value)?.label ??
            sdl.schema.value,
          panel: {
            open: schemaOpen,
            onOpenChange: setSchemaOpen,
            content: (
              <FilterPanel
                kind="single"
                label={text.filters.schema.label}
                options={sdl.schema.options}
                search={search(text.filters.schema.search)}
                empty={text.filters.schema.empty}
                value={sdl.schema.value}
                onValueChange={value => {
                  sdl.schema!.onValueChange(value);
                  setSchemaOpen(false);
                }}
              />
            ),
          },
        },
      ]
    : [];

  const chips: FilterChipProps[] = [
    ...schemaChip,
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
            name: group.label,
            value: summary(filters.subgraphs, group.many),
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

  const frame: SchemaFrameState = {
    filters,
    set,
    clear: () => setFilters({ ...noSchemaFilters, range: filters.range }),
    filtered,
    types,
    schema,
    rangeWords,
    asked: { target, period },
  };

  const bar = (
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
        <SegmentedControl
          aria-label={text.views.label}
          value={sdl ? 'sdl' : 'reference'}
          onValueChange={value => onViewPick?.(value as 'reference' | 'sdl')}
          options={[
            { value: 'reference', label: text.views.reference },
            { value: 'sdl', label: text.views.sdl },
          ]}
        />
      }
    />
  );

  return (
    <FixtureShell scope="target" {...place.shell} startOn={{ section: 'Schema', page: 'Schema' }}>
      {({ toolbar }) =>
        sdl ? (
          <PageWide toolbar={toolbar} head={sdl.head(frame)} bar={bar}>
            {children(frame)}
          </PageWide>
        ) : (
          <PageRail
            toolbar={toolbar}
            bar={bar}
            rail={
              <TypeIndex
                labels={typeIndexLabels}
                count={
                  loading || (byStatus && types.length > 0)
                    ? undefined
                    : text.count(filtered || noSchema ? types.length : schema.counts.types)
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
            {children(frame)}
          </PageRail>
        )
      }
    </FixtureShell>
  );
}
