import { useState, type ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { Text } from '@graphql-hive/honeycomb-primitives';
import { insightsFilters, longFilter, namedFilters } from '../../../fixtures/filters';
import { filterRowLabels } from '../../../fixtures/labels';
import { ControlsRow } from '../../layouts/controls-row/controls-row';
import { FilterRow, type FilterChipProps } from './filter-row';
import { filterRowPreviewStyles } from './filter-row.preview.css';

export const nav: NavPath = 'Filters/FilterRow';

const noop = () => {};

const panel = (name: string) => ({
  content: (
    <div className={filterRowPreviewStyles.panel}>
      <Text variant="body-dense" tone="secondary">
        {name} goes here.
      </Text>
    </div>
  ),
});

const date: FilterChipProps = {
  id: 'date',
  name: 'Date range',
  icon: 'calendar-blank',
  value: 'Last 7 days',
  panel: panel('The DateRangeMenu'),
};

const schema: FilterChipProps = {
  id: 'schema',
  name: 'Schema',
  icon: 'tree-structure',
  value: 'API schema',
  panel: panel('A FilterPanel'),
};

type RowProps = { chips: number; saved: boolean; action: boolean; schema: boolean };

function Row({ chips, saved, action, schema: showSchema }: RowProps): ReactElement {
  const [removed, setRemoved] = useState<string[]>([]);
  const [savedOn, setSavedOn] = useState(true);
  const shown = insightsFilters.slice(0, chips).filter(chip => !removed.includes(chip.id));

  return (
    <FilterRow
      labels={filterRowLabels}
      menu={panel('The FilterMenu')}
      count={shown.length > 0 && !saved ? shown.length : undefined}
      saved={saved && savedOn ? { name: 'Checkout', onRemove: () => setSavedOn(false) } : undefined}
      filters={[
        ...(showSchema ? [schema] : []),
        date,
        ...shown.map(chip => ({
          ...chip,
          panel: chip.id === 'operation' ? panel('A FilterPanel') : undefined,
          onRemove: () => setRemoved([...removed, chip.id]),
        })),
      ]}
      action={action ? { label: 'Save filter', onClick: noop } : undefined}
    />
  );
}

export const Playground = createPreview({
  controls: defineControls({
    chips: { type: 'select', options: ['0', '1', '2', '3'], default: '1' },
    schema: { type: 'boolean', default: false },
    saved: { type: 'boolean', default: false },
    action: { type: 'boolean', default: false },
  }),
  render: ({ chips, schema: showSchema, saved, action }) => (
    <div className={filterRowPreviewStyles.page}>
      <ControlsRow
        leading={
          <Row
            key={`${chips}${saved}`}
            chips={Number(chips)}
            schema={showSchema}
            saved={saved}
            action={action}
          />
        }
        trailing={
          <Text variant="help" tone="tertiary">
            Updated 2 min ago
          </Text>
        }
      />
    </div>
  ),
});

export const Kinds = createPreview(() => (
  <div className={filterRowPreviewStyles.page}>
    <FilterRow labels={filterRowLabels} filters={[]} />
    <FilterRow labels={filterRowLabels} filters={[]} count={2} menu={panel('The FilterMenu')} />
    <FilterRow
      labels={filterRowLabels}
      filters={[date]}
      saved={{ name: 'Checkout', onRemove: noop }}
      menu={panel('The FilterMenu')}
    />
    <FilterRow
      labels={filterRowLabels}
      filters={insightsFilters.map(chip => ({ ...chip, onRemove: noop }))}
    />
    <FilterRow
      labels={filterRowLabels}
      filters={namedFilters.map((chip, index) => ({
        ...chip,
        onRemove: noop,
        panel: index === 0 ? panel('A FilterPanel') : undefined,
      }))}
      action={{ label: 'Save filter', onClick: noop }}
    />
  </div>
));

export const LongContent = createPreview(() => (
  <div className={filterRowPreviewStyles.page}>
    <div className={filterRowPreviewStyles.squeezed}>
      <FilterRow
        labels={filterRowLabels}
        filters={[
          date,
          { ...longFilter, onRemove: noop },
          { ...longFilter, id: 'long-menu', onRemove: noop, panel: panel('A FilterPanel') },
          ...namedFilters.map(chip => ({ ...chip, onRemove: noop })),
        ]}
        action={{ label: 'Save filter', onClick: noop }}
      />
    </div>
  </div>
));
