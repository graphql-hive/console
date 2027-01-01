import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { FilterChip, Text } from '@graphql-hive/honeycomb-primitives';
import { foundationsStyles } from '../../../foundations/foundations.css';

export const nav: NavPath = 'Primitives/FilterChip';

const panel = {
  kind: 'menu',
  content: <Text tone="secondary">What the chip opens.</Text>,
} as const;

export const Playground = createPreview({
  controls: defineControls({
    surface: { type: 'select', options: ['raised', 'inset', 'flat'], default: 'raised' },
    name: { type: 'text', default: 'Variables' },
    value: { type: 'text', default: '2' },
    opens: { type: 'boolean', default: true },
    removable: { type: 'boolean', default: false },
    dot: { type: 'boolean', default: false },
    opensUp: { type: 'boolean', default: false },
  }),
  render: ({ surface, name, value, opens, removable, dot, opensUp }) => (
    <div className={foundationsStyles.page}>
      <FilterChip
        surface={surface}
        chip={{
          name,
          value,
          dot: dot ? 'Needs a look' : undefined,
          panel: opens ? { ...panel, side: opensUp ? 'top' : 'bottom' } : undefined,
          onRemove: removable ? () => {} : undefined,
        }}
        labels={{ remove: chip => `Remove the ${chip} filter` }}
      />
    </div>
  ),
});

export const Surfaces = createPreview(() => (
  <div className={foundationsStyles.page}>
    <div className={foundationsStyles.row}>
      <FilterChip chip={{ name: 'Client', operator: 'is', value: 'web-app', panel }} />
      <FilterChip surface="inset" chip={{ name: 'Variables', value: 2, panel }} />
      <FilterChip surface="inset" chip={{ name: 'Headers', value: 1, panel }} />
      <FilterChip surface="flat" chip={{ name: 'Extensions', value: 1, panel }} />
    </div>
  </div>
));

// A dot says something inside what the chip opens needs a look.
export const WithDot = createPreview(() => (
  <div className={foundationsStyles.page}>
    <div className={foundationsStyles.row}>
      <FilterChip
        surface="inset"
        chip={{
          name: 'Documents',
          icon: 'files',
          value: 'productPage',
          dot: 'Unsaved documents',
          panel,
        }}
      />
    </div>
  </div>
));

// With an icon the name moves to a tooltip. `preview` adds what the panel holds to that tooltip.
export const IconAndPreview = createPreview(() => (
  <div className={foundationsStyles.page}>
    <div className={foundationsStyles.row}>
      <FilterChip
        surface="inset"
        chip={{ name: 'Variables', icon: 'brackets-curly', value: 2, panel }}
      />
      <FilterChip
        surface="inset"
        chip={{
          name: 'Variables',
          icon: 'brackets-curly',
          value: 2,
          preview: '$upc "top-1", $reviews 3',
          panel,
        }}
      />
    </div>
  </div>
));
