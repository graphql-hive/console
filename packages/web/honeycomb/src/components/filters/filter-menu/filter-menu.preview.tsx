import { useState, type ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import {
  clientOptions,
  mySavedFilters,
  operationOptions,
  sharedSavedFilters,
  subgraphOptions,
} from '../../../fixtures/filters';
import { clearLabel, filterRowLabels, saveFilterLabels } from '../../../fixtures/labels';
import { FilterPanel } from '../filter-panel/filter-panel';
import { FilterRow, type FilterChipProps } from '../filter-row/filter-row';
import { SavedFilterList, type SavedFilterEntry } from '../saved-filter-list/saved-filter-list';
import { FilterMenu, type FilterMenuEntry } from './filter-menu';
import { filterMenuPreviewStyles } from './filter-menu.preview.css';

export const nav: NavPath = 'Filters/FilterMenu';

const search = (placeholder: string) => ({ label: placeholder, placeholder, clearLabel });

const summary = (picked: readonly string[], many: string) =>
  picked.length === 1 ? picked[0]! : `${picked.length} ${many}`;

const metadata = {
  owner: ['checkout-team', 'catalog-team', 'platform-team'],
  tier: ['critical', 'standard'],
  pii: ['true', 'false'],
};

type Page = 'insights' | 'checks' | 'schema';

function Filters({ page, startOpen }: { page: Page; startOpen: boolean }): ReactElement {
  const [operations, setOperations] = useState<string[]>([]);
  const [clients, setClients] = useState<string[]>([]);
  const [field, setField] = useState('');
  const [subgraph, setSubgraph] = useState('');
  const [onlyChanges, setOnlyChanges] = useState(false);
  const [meta, setMeta] = useState<Record<string, string[]>>({});
  const [savedOn, setSavedOn] = useState<string>();
  const [open, setOpen] = useState(startOpen);

  const all = [...mySavedFilters, ...sharedSavedFilters];
  const pick = (entries: readonly Pick<SavedFilterEntry, 'id' | 'name'>[]) =>
    entries.map(entry => ({
      ...entry,
      current: entry.id === savedOn,
      onSelect: () => {
        setSavedOn(entry.id);
        setOpen(startOpen);
      },
    }));

  const operation: FilterMenuEntry = {
    id: 'operation',
    label: 'Operation',
    icon: 'code',
    panel: (
      <FilterPanel
        kind="items"
        label="Operations"
        options={operationOptions}
        search={search('Find an operation')}
        empty="No operation matches."
        value={operations}
        onValueChange={setOperations}
      />
    ),
  };
  const client: FilterMenuEntry = {
    id: 'client',
    label: 'Client',
    icon: 'devices',
    panel: (
      <FilterPanel
        kind="items"
        label="Clients"
        options={clientOptions}
        search={search('Find a client')}
        note="Showing the 6 most frequent in the selected date range."
        empty="No client matches."
        value={clients}
        onValueChange={setClients}
      />
    ),
  };
  const fieldRow: FilterMenuEntry = {
    id: 'field',
    label: 'Field',
    icon: 'textbox',
    panel: (
      <FilterPanel
        kind="text"
        label="Field"
        placeholder="Find a field"
        clearLabel={clearLabel}
        value={field}
        onValueChange={setField}
      />
    ),
  };
  const subgraphRow: FilterMenuEntry = {
    id: 'subgraph',
    label: 'Subgraph',
    icon: 'package',
    panel: (
      <FilterPanel
        kind="single"
        label="Subgraphs"
        options={subgraphOptions}
        search={search('Find a subgraph')}
        empty="No subgraph matches."
        value={subgraph}
        onValueChange={setSubgraph}
      />
    ),
  };
  const saved: FilterMenuEntry[] = [
    { type: 'divider' },
    {
      id: 'mine',
      label: saveFilterLabels.mine,
      kind: 'menu',
      panel: (
        <SavedFilterList
          label={saveFilterLabels.mine}
          items={pick(mySavedFilters)}
          empty={saveFilterLabels.empty}
        />
      ),
    },
    {
      id: 'shared',
      label: saveFilterLabels.shared,
      kind: 'menu',
      panel: (
        <SavedFilterList
          label={saveFilterLabels.shared}
          items={pick(sharedSavedFilters)}
          empty={saveFilterLabels.empty}
        />
      ),
    },
    { type: 'action', id: 'manage', label: 'Manage saved filters', href: '#saved-filters' },
  ];

  const menus: Record<Page, FilterMenuEntry[]> = {
    insights: [operation, client, fieldRow, ...saved],
    checks: [
      subgraphRow,
      { type: 'divider' },
      {
        type: 'toggle',
        id: 'changes',
        label: 'Only with changes',
        checked: onlyChanges,
        onCheckedChange: setOnlyChanges,
      },
    ],
    schema: [
      fieldRow,
      subgraphRow,
      {
        type: 'nested',
        id: 'metadata',
        label: 'Metadata',
        icon: 'bookmark-simple',
        items: Object.entries(metadata).map(([name, values]) => ({
          id: name,
          label: name,
          panel: (
            <FilterPanel
              kind="items"
              label={name}
              options={values.map(value => ({ value, label: value }))}
              empty="No value matches."
              value={meta[name] ?? []}
              onValueChange={next => setMeta({ ...meta, [name]: next })}
            />
          ),
        })),
      },
    ],
  };

  const chips: FilterChipProps[] = [
    ...(operations.length > 0
      ? [
          {
            id: 'operation',
            name: 'Operation',
            icon: 'code' as const,
            value: summary(operations, 'operations'),
            onRemove: () => setOperations([]),
            panel: { content: operation.panel },
          },
        ]
      : []),
    ...(clients.length > 0
      ? [
          {
            id: 'client',
            name: 'Client',
            icon: 'devices' as const,
            value: summary(clients, 'clients'),
            onRemove: () => setClients([]),
            panel: { content: client.panel },
          },
        ]
      : []),
    ...(field
      ? [
          {
            id: 'field',
            name: 'Field',
            icon: 'textbox' as const,
            value: field,
            onRemove: () => setField(''),
          },
        ]
      : []),
    ...(subgraph
      ? [
          {
            id: 'subgraph',
            name: 'Subgraph',
            icon: 'package' as const,
            value: subgraph,
            onRemove: () => setSubgraph(''),
          },
        ]
      : []),
    ...Object.entries(meta)
      .filter(([, values]) => values.length > 0)
      .map(([name, values]) => ({
        id: `meta-${name}`,
        name,
        value: summary(values, 'values'),
        onRemove: () => setMeta({ ...meta, [name]: [] }),
      })),
  ];

  return (
    <FilterRow
      labels={filterRowLabels}
      count={chips.length > 0 ? chips.length : undefined}
      saved={
        savedOn === undefined
          ? undefined
          : {
              name: all.find(entry => entry.id === savedOn)?.name,
              onRemove: () => setSavedOn(undefined),
            }
      }
      menu={{
        kind: 'menu',
        content: <FilterMenu label="Filters" items={menus[page]} />,
        open,
        onOpenChange: next => setOpen(startOpen || next),
      }}
      filters={chips}
    />
  );
}

export const Playground = createPreview({
  controls: defineControls({
    page: { type: 'select', options: ['insights', 'checks', 'schema'], default: 'insights' },
    keepOpen: { type: 'boolean', default: false },
  }),
  render: ({ page, keepOpen }) => (
    <div className={filterMenuPreviewStyles.page}>
      <Filters key={`${page}${keepOpen}`} page={page} startOpen={keepOpen} />
    </div>
  ),
});

export const Nested = createPreview(() => (
  <div className={filterMenuPreviewStyles.page}>
    <Filters page="schema" startOpen={false} />
  </div>
));
