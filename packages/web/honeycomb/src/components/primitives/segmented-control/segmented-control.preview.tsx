import { useState } from 'react';
import { createPreview, type NavPath } from 'react-foundry';
import { SegmentedControl, Stack, Text } from '@graphql-hive/honeycomb-primitives';
import { HeldSegmentedControl } from '../../../fixtures/held-segmented-control';
import { foundationsStyles } from '../../../foundations/foundations.css';

export const nav: NavPath = 'Primitives/SegmentedControl';

export const Sizes = createPreview(() => {
  const [range, setRange] = useState('7d');

  return (
    <div className={foundationsStyles.page}>
      <Stack gap={4}>
        <div>
          <HeldSegmentedControl
            aria-label="View"
            start="insights"
            options={[
              { value: 'insights', label: 'Insights' },
              { value: 'checks', label: 'Checks', count: 3 },
              { value: 'history', label: 'History' },
              { value: 'traces', label: 'Traces' },
            ]}
          />
        </div>
        <div>
          <SegmentedControl
            aria-label="Time range"
            size="sm"
            value={range}
            onValueChange={setRange}
            options={['1h', '7d', '30d', '90d'].map(value => ({ value, label: value }))}
          />
        </div>
        <Text variant="body-dense" tone="secondary">
          Selected range: {range}
        </Text>
      </Stack>
    </div>
  );
});

export const IconsAndDisabled = createPreview(() => (
  <div className={foundationsStyles.page}>
    <Stack gap={4}>
      <div>
        <HeldSegmentedControl
          aria-label="Layout"
          start="list"
          options={[
            {
              value: 'list',
              label: 'List',
              description: 'One row per item, with every column.',
              icon: 'list',
              iconOnly: true,
            },
            {
              value: 'grid',
              label: 'Grid',
              description: 'Cards, with the main figures only.',
              icon: 'squares-four',
              iconOnly: true,
            },
          ]}
        />
      </div>
      <div>
        <HeldSegmentedControl
          aria-label="Schema"
          start="sdl"
          options={[
            { value: 'sdl', label: 'SDL', icon: 'code' },
            { value: 'api', label: 'API schema', disabled: true },
          ]}
        />
      </div>
    </Stack>
  </div>
));
