import { useState, type ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { floatingStyles } from '@graphql-hive/honeycomb-primitives/components/floating/floating/floating.css';
import { mySavedFilters, sharedSavedFilters } from '../../../fixtures/filters';
import { saveFilterLabels } from '../../../fixtures/labels';
import { SavedFilterList, type SavedFilterEntry } from './saved-filter-list';
import { filterPanelPreviewStyles } from '../filter-panel/filter-panel.preview.css';

export const nav: NavPath = 'Filters/SavedFilterList';

type ListProps = { label: string; entries: readonly Pick<SavedFilterEntry, 'id' | 'name'>[] };

function List({ label, entries }: ListProps): ReactElement {
  const [current, setCurrent] = useState(entries[0]?.id);
  return (
    <div className={floatingStyles.floating({ kind: 'menu' })}>
      <SavedFilterList
        label={label}
        empty={saveFilterLabels.empty}
        items={entries.map(entry => ({
          ...entry,
          current: entry.id === current,
          onSelect: () => setCurrent(entry.id),
        }))}
      />
    </div>
  );
}

export const Playground = createPreview({
  controls: defineControls({
    state: { type: 'select', options: ['list', 'empty'], default: 'list' },
  }),
  render: ({ state }) => (
    <div className={filterPanelPreviewStyles.page}>
      <List
        key={state}
        label={saveFilterLabels.mine}
        entries={state === 'list' ? mySavedFilters : []}
      />
    </div>
  ),
});

export const States = createPreview(() => (
  <div className={filterPanelPreviewStyles.page}>
    <List label={saveFilterLabels.mine} entries={mySavedFilters} />
    <List label={saveFilterLabels.mine} entries={[]} />
  </div>
));

/** Names longer than the list cut off at its edge. */
export const EdgeContent = createPreview(() => (
  <div className={filterPanelPreviewStyles.page}>
    <List label={saveFilterLabels.shared} entries={sharedSavedFilters} />
  </div>
));
