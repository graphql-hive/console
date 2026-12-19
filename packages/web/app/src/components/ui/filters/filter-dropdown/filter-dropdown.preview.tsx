import { useState } from 'react';
import { createPreview, type NavPath } from 'react-foundry';
import type { RangeValue } from '../filter-menu/types';
import { FilterDropdown } from './filter-dropdown';
import { RangeFilterChip } from './range-filter-chip';
import { TextListFilterChip } from './text-list-filter-chip';
import type { FilterItem, FilterSelection } from './types';

export const nav: NavPath = 'Components/Filters/FilterDropdown';

const CLIENTS: FilterItem[] = [
  { name: 'Hive CLI', values: Array.from({ length: 18 }, (_, i) => `0.12.${i}`) },
  { name: 'Hive Client', values: ['1.0.0', '1.0.1', '1.1.0'] },
  { name: 'hive-gateway', values: ['0.1.0', '0.2.0', '0.3.0', '1.0.0'] },
  { name: 'graphql-yoga', values: ['5.0.0', '5.1.0', '5.2.0', '5.3.0'] },
  { name: 'apollo-rover', values: ['0.23.0', '0.24.0', '0.25.0'] },
  { name: 'graphql-mesh', values: ['1.0.0', '1.1.0', '1.2.0'] },
  { name: 'cosmo-router', values: ['0.1.0', '0.2.0', '0.3.0'] },
  { name: 'stellate-edge', values: ['0.9.0', '0.10.0'] },
  { name: 'hive-schema-registry-worker', values: ['2.4.0', '2.3.0'] },
  { name: 'unknown', values: [] },
];

/** Flat dimension: items with no sub-values render without a sub-panel. */
const SEVERITIES: FilterItem[] = [
  { name: 'Breaking', values: [] },
  { name: 'Dangerous', values: [] },
  { name: 'Safe', values: [] },
];

function SelectionReadout({ selected }: { selected: FilterSelection[] }) {
  if (selected.length === 0) {
    return <div className="text-sm text-fg-subtle">No filters active</div>;
  }

  return (
    <ul className="space-y-1 text-sm">
      {selected.map(selection => (
        <li key={selection.name} className="text-fg-default">
          <span className="font-medium text-fg">{selection.name}</span>
          {': '}
          {selection.values === null ? (
            <span className="text-fg-subtle italic">all</span>
          ) : (
            <span className="text-fg-muted">{selection.values.join(', ')}</span>
          )}
        </li>
      ))}
    </ul>
  );
}

function FilterHarness({
  items,
  label,
  labelPlural,
  valuesLabel,
  initial = [],
  withExcludeMode = false,
  disabled,
  singleSelect,
  alwaysShowSearch,
}: {
  items: FilterItem[];
  label: string;
  labelPlural?: string;
  valuesLabel?: string;
  initial?: FilterSelection[];
  withExcludeMode?: boolean;
  disabled?: boolean;
  singleSelect?: boolean;
  alwaysShowSearch?: boolean;
}) {
  const [selected, setSelected] = useState<FilterSelection[]>(initial);
  const [exclude, setExclude] = useState(false);

  return (
    // items-start: the chip is inline-flex, and a stretch-aligned column would
    // pull it to the full width of the harness.
    <div className="flex w-80 flex-col items-start gap-6">
      <FilterDropdown
        items={items}
        label={label}
        labelPlural={labelPlural}
        selectedItems={selected}
        onChange={setSelected}
        onRemove={() => setSelected([])}
        valuesLabel={valuesLabel}
        excludeMode={withExcludeMode ? exclude : undefined}
        onExcludeModeChange={withExcludeMode ? setExclude : undefined}
        disabled={disabled}
        singleSelect={singleSelect}
        alwaysShowSearch={alwaysShowSearch}
      />
      <div>
        <div className="mb-2 text-xs font-medium tracking-wider text-fg-subtle uppercase">
          Selection
        </div>
        <SelectionReadout selected={selected} />
      </div>
    </div>
  );
}

export const Default = createPreview(() => (
  <FilterHarness items={CLIENTS} label="Client" valuesLabel="versions" />
));

export const WithSelections = createPreview(() => (
  <FilterHarness
    items={CLIENTS}
    label="Client"
    valuesLabel="versions"
    initial={[
      { name: 'Hive CLI', values: ['0.12.1', '0.12.3'] },
      { name: 'hive-gateway', values: null },
    ]}
  />
));

/** `excludeMode` adds the is / is-not toggle to the chip. */
export const ExcludeMode = createPreview(() => (
  <FilterHarness
    items={CLIENTS}
    label="Client"
    valuesLabel="versions"
    initial={[{ name: 'Hive CLI', values: null }]}
    withExcludeMode
  />
));

export const FlatItems = createPreview(() => (
  <FilterHarness
    items={SEVERITIES}
    label="Severity"
    labelPlural="severities"
    initial={[{ name: 'Breaking', values: null }]}
  />
));

function RangeChipHarness(props: { initial: RangeValue }) {
  const [value, setValue] = useState(props.initial);
  return (
    <RangeFilterChip
      label="Duration"
      bounds={{ min: 0, max: 100_000 }}
      unit="ms"
      value={value}
      onChange={setValue}
      onRemove={() => setValue(props.initial)}
    />
  );
}

/** The range chip in its three shapes: both bounds, a minimum only, a maximum only. */
/** Pick one: the chip names the value, the list marks it with a trailing check. */
export const SingleSelect = createPreview(() => (
  <FilterHarness
    items={SEVERITIES}
    label="Severity"
    labelPlural="severities"
    initial={[{ name: 'Breaking', values: null }]}
    singleSelect
  />
));

export const RangeChip = createPreview(() => (
  <div className="flex flex-col items-start gap-3">
    <p className="text-xs text-fg-secondary">
      The middle segment reopens the Min/Max panel. X resets each example to its starting range.
    </p>
    <RangeChipHarness initial={{ min: 100, max: 500 }} />
    <RangeChipHarness initial={{ min: 2000, max: null }} />
    <RangeChipHarness initial={{ min: null, max: 60_000 }} />
  </div>
));

/** The list chip shows a count; its middle segment reopens the list to add or remove values. */
export const TextListChip = createPreview(() => {
  const [ids, setIds] = useState([
    '4bf92f3577b34da6a3ce929d0e0e4736',
    '00f067aa0ba902b7a3ce929d0e0e4736',
    'd4cda95b652f4a1592b449d5929fda1b',
  ]);
  return (
    <div className="flex flex-col items-start gap-3">
      <p className="text-xs text-fg-secondary">
        Remove ids from the list until one is left to see the singular. X clears the list, and the
        chip stays here so the empty state is visible.
      </p>
      <TextListFilterChip
        label="Trace ID"
        values={ids}
        onChange={setIds}
        onRemove={() => setIds([])}
        countNoun="id"
      />
    </div>
  );
});

export const Playground = createPreview({
  controls: {
    items: { type: 'radio', options: ['clients', 'severities'], default: 'clients' },
    excludeMode: { type: 'boolean', default: false },
    singleSelect: { type: 'boolean', default: false },
    alwaysShowSearch: { type: 'boolean', default: false },
    disabled: { type: 'boolean', default: false },
  },
  render: v =>
    v.items === 'clients' ? (
      <FilterHarness
        key="clients"
        items={CLIENTS}
        label="Client"
        valuesLabel="versions"
        withExcludeMode={v.excludeMode}
        singleSelect={v.singleSelect}
        alwaysShowSearch={v.alwaysShowSearch}
        disabled={v.disabled}
      />
    ) : (
      <FilterHarness
        key="severities"
        items={SEVERITIES}
        label="Severity"
        labelPlural="severities"
        withExcludeMode={v.excludeMode}
        singleSelect={v.singleSelect}
        alwaysShowSearch={v.alwaysShowSearch}
        disabled={v.disabled}
      />
    ),
});
