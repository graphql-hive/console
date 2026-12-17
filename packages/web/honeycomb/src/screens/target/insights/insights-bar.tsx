import { useState, type ReactElement } from 'react';
import { Text, ToastProvider, useToast } from '@graphql-hive/honeycomb-primitives';
import type { DateRangeText } from '../../../components/filters/date-range-menu/date-range-menu';
import {
  FilterMenu,
  type FilterMenuActionEntry,
  type FilterMenuEntry,
} from '../../../components/filters/filter-menu/filter-menu';
import { FilterPanel } from '../../../components/filters/filter-panel/filter-panel';
import { FilterRow, type FilterChipProps } from '../../../components/filters/filter-row/filter-row';
import { SaveFilterPanel } from '../../../components/filters/save-filter-panel/save-filter-panel';
import { SavedFilterList } from '../../../components/filters/saved-filter-list/saved-filter-list';
import { ControlsRow } from '../../../components/layouts/controls-row/controls-row';
import { clientOptions, visibilityOptions } from '../../../fixtures/filters';
import { insightsHead } from '../../../fixtures/insights';
import {
  clearLabel,
  filterRowLabels,
  saveFilterLabels,
  toastLabels,
} from '../../../fixtures/labels';
import { nectar, send, useAnswer } from '../../../fixtures/nectar';
import {
  InsightsBarDocument,
  periodOf,
  toBarOptions,
  toRetention,
} from '../../../fixtures/queries/insights';
import {
  CreateSavedFilterDocument,
  SavedFiltersDocument,
  savedFiltersOf,
  toConfiguration,
  toInsightsFilters,
  UpdateSavedFilterDocument,
} from '../../../fixtures/queries/insights-saved-filters';
import { useDateChip } from '../../date-chip';

export type InsightsFilters = {
  operations: string[];
  clients: string[];
  field: string;
  range: DateRangeText;
};
type Filters = InsightsFilters;

/** The target the bar asks nectar about. */
export type InsightsPlace = { organization: string; project: string; target: string };

const week: DateRangeText = { from: 'now-7d', to: 'now' };
const none: Filters = { operations: [], clients: [], field: '', range: week };

/** The Insights pages with nothing narrowed: every operation and client, over the last 7 days. */
export const noInsightsFilters = none;

export type InsightsBarProps = {
  /** The filters. With `onFiltersChange` the host holds them, as a router does in the address. */
  filters?: InsightsFilters;
  onFiltersChange?: (filters: InsightsFilters) => void;
  /** Off on an operation's page, which is already one operation. */
  operationFilter?: boolean;
  /** Off on a client's page, which is already one client. */
  clientFilter?: boolean;
  /** Where Manage saved filters goes. */
  manageLink?: { href?: string; render?: FilterMenuActionEntry['render'] };
  /** The target whose operations, clients and saved filters the bar offers. */
  place: InsightsPlace;
  /** What the numbers are compared with, at the bar's end. */
  compared?: string;
};

// What each saved filter in the fixtures narrows the page to, for the links drawn on fixture ids.
const savedAs: Record<string, Partial<Filters>> = {
  mobile: { clients: ['storefront-web'] },
  checkout: { operations: ['AddToCart', 'CartSummary', 'CheckoutSubmit'] },
  'admin-errors': { clients: ['admin-app'], range: { from: 'now-24h', to: 'now' } },
  slow: { range: { from: 'now-24h', to: 'now' } },
  deprecated: { clients: ['storefront-web'], field: 'User.fullName' },
  'no-cli': {
    clients: clientOptions.map(option => option.value).filter(name => name !== 'Hive CLI'),
  },
  debugging: { operations: ['MemberList'], range: { from: 'now-1h', to: 'now' } },
  'full-name': { field: 'User.fullName' },
};

/** What a saved filter narrows the Insights pages to, by its id. */
export const savedFilterFilters = (id: string): InsightsFilters => ({ ...none, ...savedAs[id] });

const same = (a: Filters, b: Filters) => JSON.stringify(a) === JSON.stringify(b);

const summary = (picked: readonly string[], many: string) =>
  picked.length === 1 ? picked[0]! : `${picked.length} ${many}`;

const search = (placeholder: string) => ({ label: placeholder, placeholder, clearLabel });

function Bar({
  filters: given,
  onFiltersChange,
  operationFilter = true,
  clientFilter = true,
  manageLink,
  place,
  compared = insightsHead.compared,
}: InsightsBarProps): ReactElement {
  const toasts = useToast();
  const [own, setOwn] = useState(none);
  const filters = onFiltersChange ? (given ?? none) : own;
  const setFilters = onFiltersChange ?? setOwn;
  const target = {
    bySelector: {
      organizationSlug: place.organization,
      projectSlug: place.project,
      targetSlug: place.target,
    },
  };
  const offered = useAnswer(InsightsBarDocument, {
    organizationSlug: place.organization,
    target,
    period: periodOf(filters.range, nectar.now),
  });
  const kept = useAnswer(SavedFiltersDocument, { target })?.target;
  const options = toBarOptions(offered?.target);
  const saved = savedFiltersOf(kept).map(entry => ({
    id: entry.id,
    name: entry.name,
    shared: entry.visibility === 'SHARED',
    changeable: entry.viewerCanUpdate,
    filters: toInsightsFilters(entry.filters, options),
  }));
  // By name, which is what a filter just saved is known by.
  const [savedOn, setSavedOn] = useState<string>();
  const [menuOpen, setMenuOpen] = useState(false);
  const [saveOpen, setSaveOpen] = useState(false);
  const [name, setName] = useState('');
  const [visibility, setVisibility] = useState('private');

  const on = saved.find(entry => entry.name === savedOn);
  const maySave = kept?.viewerCanCreateSavedFilter ?? false;
  const mayShare = kept?.viewerCanShareSavedFilter ?? false;
  const set = (next: Partial<Filters>) => setFilters({ ...filters, ...next });
  const taken = saved.some(entry => entry.name === name.trim());

  const save = () => {
    const made = name.trim();
    const refused = send(CreateSavedFilterDocument, {
      input: {
        target,
        name: made,
        visibility: visibility === 'shared' && mayShare ? 'SHARED' : 'PRIVATE',
        insightsFilter: toConfiguration(filters),
      },
    });
    if (refused) {
      toasts.add({ tone: 'danger', title: refused });
      return;
    }
    setSavedOn(made);
    setSaveOpen(false);
    setName('');
    toasts.add({ tone: 'success', title: `Saved “${made}”` });
  };

  const update = () => {
    const refused = on
      ? send(UpdateSavedFilterDocument, {
          input: { target, id: on.id, insightsFilter: toConfiguration(filters) },
        })
      : undefined;
    setSaveOpen(false);
    toasts.add(
      refused
        ? { tone: 'danger', title: refused }
        : { tone: 'success', title: `Updated “${on?.name}”` },
    );
  };

  const list = (label: string, shared: boolean) => (
    <SavedFilterList
      label={label}
      empty={saveFilterLabels.empty}
      items={saved
        .filter(entry => entry.shared === shared)
        .map(entry => ({
          id: entry.id,
          name: entry.name,
          current: entry.name === savedOn,
          onSelect: () => {
            setFilters(entry.filters);
            setSavedOn(entry.name);
            setMenuOpen(false);
          },
        }))}
    />
  );

  const operationPanel = (
    <FilterPanel
      kind="items"
      label="Operations"
      options={options.operations}
      search={search('Find an operation')}
      empty="No operation matches."
      value={filters.operations}
      onValueChange={operations => set({ operations })}
    />
  );
  const clientPanel = (
    <FilterPanel
      kind="items"
      label="Clients"
      options={options.clients}
      search={search('Find a client')}
      note={options.clientsNote}
      empty="No client matches."
      value={filters.clients}
      onValueChange={clients => set({ clients })}
    />
  );

  const menu: FilterMenuEntry[] = [
    ...(operationFilter
      ? [{ id: 'operation', label: 'Operation', icon: 'code' as const, panel: operationPanel }]
      : []),
    ...(clientFilter
      ? [{ id: 'client', label: 'Client', icon: 'devices' as const, panel: clientPanel }]
      : []),
    {
      id: 'field',
      label: 'Field',
      icon: 'textbox',
      panel: (
        <FilterPanel
          kind="text"
          label="Field"
          placeholder="Find a field"
          clearLabel={clearLabel}
          value={filters.field}
          onValueChange={field => set({ field })}
        />
      ),
    },
    { type: 'divider' },
    {
      id: 'mine',
      label: saveFilterLabels.mine,
      kind: 'menu',
      panel: list(saveFilterLabels.mine, false),
    },
    {
      id: 'shared',
      label: saveFilterLabels.shared,
      kind: 'menu',
      panel: list(saveFilterLabels.shared, true),
    },
    {
      type: 'action',
      id: 'manage',
      label: 'Manage saved filters',
      href: '#saved-filters',
      ...manageLink,
    },
  ];

  const dateChip = useDateChip(
    filters.range,
    range => set({ range }),
    toRetention(offered, nectar.now),
  );
  const chips: FilterChipProps[] = [
    dateChip,
    ...(operationFilter && filters.operations.length > 0
      ? [
          {
            id: 'operation',
            name: 'Operation',
            icon: 'code' as const,
            value: summary(filters.operations.map(options.nameOf), 'operations'),
            onRemove: () => set({ operations: [] }),
            panel: { content: operationPanel },
          },
        ]
      : []),
    ...(clientFilter && filters.clients.length > 0
      ? [
          {
            id: 'client',
            name: 'Client',
            icon: 'devices' as const,
            value: summary(filters.clients, 'clients'),
            onRemove: () => set({ clients: [] }),
            panel: { content: clientPanel },
          },
        ]
      : []),
    ...(filters.field
      ? [
          {
            id: 'field',
            name: 'Field',
            icon: 'textbox' as const,
            value: filters.field,
            onRemove: () => set({ field: '' }),
          },
        ]
      : []),
  ];

  const savable = on
    ? on.changeable && !same(on.filters, filters)
    : maySave && !same(none, filters);

  return (
    <ControlsRow
      leading={
        <FilterRow
          labels={filterRowLabels}
          count={chips.length > 1 ? chips.length - 1 : undefined}
          menu={{
            kind: 'menu',
            open: menuOpen,
            onOpenChange: setMenuOpen,
            content: <FilterMenu label={filterRowLabels.row} items={menu} />,
          }}
          saved={
            on
              ? {
                  name: on.name,
                  onRemove: () => {
                    setSavedOn(undefined);
                    setFilters(none);
                  },
                }
              : undefined
          }
          filters={chips}
          action={
            savable
              ? {
                  label: on ? saveFilterLabels.updateAction : saveFilterLabels.action,
                  panel: {
                    open: saveOpen,
                    onOpenChange: setSaveOpen,
                    content: on ? (
                      <SaveFilterPanel
                        kind="update"
                        title={saveFilterLabels.update.title(on.name)}
                        description={saveFilterLabels.update.description}
                        labels={saveFilterLabels.update.labels}
                        onCancel={() => setSaveOpen(false)}
                        onSubmit={update}
                      />
                    ) : (
                      <SaveFilterPanel
                        kind="save"
                        {...saveFilterLabels.save}
                        name={{
                          label: saveFilterLabels.name,
                          value: name,
                          onValueChange: setName,
                          error: taken ? saveFilterLabels.nameTaken : undefined,
                        }}
                        visibility={{
                          label: saveFilterLabels.visibility,
                          value: visibility,
                          onValueChange: setVisibility,
                          options: visibilityOptions.filter(
                            option => mayShare || option.value !== 'shared',
                          ),
                        }}
                        disabled={name.trim() === '' || taken}
                        onCancel={() => setSaveOpen(false)}
                        onSubmit={save}
                      />
                    ),
                  },
                }
              : undefined
          }
        />
      }
      trailing={
        <Text variant="help" tone="tertiary">
          {compared}
        </Text>
      }
    />
  );
}

/** The controls of the Insights page, on nectar's answers for a target. Not a component to ship. */
export function InsightsBar(props: InsightsBarProps): ReactElement {
  return (
    <ToastProvider labels={toastLabels}>
      <Bar {...props} />
    </ToastProvider>
  );
}
