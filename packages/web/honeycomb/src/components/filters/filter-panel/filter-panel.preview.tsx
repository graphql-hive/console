import { useState, type ReactElement, type ReactNode } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import {
  clientOptions,
  operationOptions,
  subgraphOptions,
  traceIds,
} from '../../../fixtures/filters';
import { clearLabel, filterRowLabels } from '../../../fixtures/labels';
import { FilterRow } from '../filter-row/filter-row';
import { FilterPanel } from './filter-panel';
import { filterPanelPreviewStyles } from './filter-panel.preview.css';

export const nav: NavPath = 'Filters/FilterPanel';

const surface = (panel: ReactNode) => (
  <div className={filterPanelPreviewStyles.surface}>{panel}</div>
);

const search = (placeholder: string) => ({ label: placeholder, placeholder, clearLabel });

function Items({ long = false }: { long?: boolean }): ReactElement {
  const [value, setValue] = useState<string[]>(long ? ['OrderHistory'] : ['admin-app', 'web']);
  return (
    <FilterPanel
      kind="items"
      label={long ? 'Operations' : 'Clients'}
      options={long ? operationOptions : clientOptions}
      search={search(long ? 'Find an operation' : 'Find a client')}
      note={
        long
          ? 'A struck-through operation is no longer in the schema.'
          : 'Showing the 6 most frequent in the selected date range.'
      }
      empty="Nothing matches."
      value={value}
      onValueChange={setValue}
    />
  );
}

function Single({ searchable = true }: { searchable?: boolean }): ReactElement {
  const [value, setValue] = useState('');
  return (
    <FilterPanel
      kind="single"
      label="Subgraphs"
      options={subgraphOptions}
      search={searchable ? search('Find a subgraph') : undefined}
      empty="No subgraph matches."
      value={value}
      onValueChange={setValue}
    />
  );
}

function Text(): ReactElement {
  const [value, setValue] = useState('');
  return (
    <FilterPanel
      kind="text"
      label="Field"
      placeholder="Find a field"
      clearLabel={clearLabel}
      value={value}
      onValueChange={setValue}
    />
  );
}

function Range(): ReactElement {
  const [value, setValue] = useState<[number, number]>([500, 5000]);
  return (
    <FilterPanel
      kind="range"
      min={0}
      max={10_000}
      step={50}
      labels={{ min: 'Min (ms)', max: 'Max (ms)' }}
      value={value}
      onValueChange={setValue}
    />
  );
}

function List({ start = traceIds }: { start?: string[] }): ReactElement {
  const [value, setValue] = useState(start);
  return (
    <FilterPanel
      kind="list"
      label="Trace IDs"
      placeholder="Paste or type trace IDs"
      clearLabel={clearLabel}
      labels={{ clearAll: 'Clear all', remove: id => `Remove ${id}` }}
      value={value}
      onValueChange={setValue}
    />
  );
}

const kinds = {
  items: <Items />,
  single: <Single />,
  text: <Text />,
  range: <Range />,
  list: <List />,
};

export const Playground = createPreview({
  controls: defineControls({
    kind: {
      type: 'select',
      options: ['items', 'single', 'text', 'range', 'list'],
      default: 'items',
    },
  }),
  render: ({ kind }) => (
    <div className={filterPanelPreviewStyles.page}>
      {surface(<div key={kind}>{kinds[kind]}</div>)}
    </div>
  ),
});

export const Kinds = createPreview(() => (
  <div className={filterPanelPreviewStyles.page}>
    {surface(<Items />)}
    {surface(<Single />)}
    {surface(<Text />)}
    {surface(<Range />)}
    {surface(<List />)}
  </div>
));

export const EdgeContent = createPreview(() => (
  <div className={filterPanelPreviewStyles.page}>
    {surface(<Items long />)}
    {surface(<Single searchable={false} />)}
    {surface(<List start={[]} />)}
  </div>
));

function Chips(): ReactElement {
  const [clients, setClients] = useState<string[]>(['admin-app']);
  const [subgraph, setSubgraph] = useState('');
  return (
    <FilterRow
      labels={filterRowLabels}
      count={clients.length > 0 ? 1 : undefined}
      filters={[
        {
          id: 'subgraph',
          name: 'Subgraph',
          icon: 'package',
          value: subgraphOptions.find(option => option.value === subgraph)?.label,
          panel: {
            content: (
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
          },
        },
        ...(clients.length > 0
          ? [
              {
                id: 'client',
                name: 'Client',
                icon: 'devices' as const,
                value: clients.length === 1 ? clients[0] : `${clients.length} clients`,
                onRemove: () => setClients([]),
                panel: {
                  content: (
                    <FilterPanel
                      kind="items"
                      label="Clients"
                      options={clientOptions}
                      search={search('Find a client')}
                      empty="No client matches."
                      value={clients}
                      onValueChange={setClients}
                    />
                  ),
                },
              },
            ]
          : []),
      ]}
    />
  );
}

export const InAChip = createPreview(() => (
  <div className={filterPanelPreviewStyles.page}>
    <Chips />
  </div>
));
