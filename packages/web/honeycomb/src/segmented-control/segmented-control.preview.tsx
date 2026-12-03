import { useState } from 'react';
import { createPreview, type NavPath } from 'react-foundry';
import { Stack } from '../stack/stack';
import { Text } from '../text/text';
import { Segment, SegmentedControl } from './segmented-control';
import * as foundations from '../foundations/foundations.css';

export const nav: NavPath = 'Forms/SegmentedControl';

export const Sizes = createPreview(() => {
  const [range, setRange] = useState('7d');

  return (
    <div className={foundations.page}>
      <Stack gap={4}>
        <div>
          <SegmentedControl aria-label="View" defaultValue="insights">
            <Segment value="insights">Insights</Segment>
            <Segment value="checks" count={3}>
              Checks
            </Segment>
            <Segment value="history">History</Segment>
            <Segment value="traces">Traces</Segment>
          </SegmentedControl>
        </div>
        <div>
          <SegmentedControl
            aria-label="Time range"
            size="sm"
            value={range}
            onValueChange={setRange}
          >
            <Segment value="1h">1h</Segment>
            <Segment value="7d">7d</Segment>
            <Segment value="30d">30d</Segment>
            <Segment value="90d">90d</Segment>
          </SegmentedControl>
        </div>
        <Text variant="body-dense" tone="secondary">
          Selected range: {range}
        </Text>
      </Stack>
    </div>
  );
});

export const IconsAndDisabled = createPreview(() => (
  <div className={foundations.page}>
    <Stack gap={4}>
      <div>
        <SegmentedControl aria-label="Layout" defaultValue="list">
          <Segment value="list" icon="list" label="List" />
          <Segment value="grid" icon="squares-four" label="Grid" />
        </SegmentedControl>
      </div>
      <div>
        <SegmentedControl aria-label="Schema" defaultValue="sdl">
          <Segment value="sdl" icon="code">
            SDL
          </Segment>
          <Segment value="api" disabled>
            API schema
          </Segment>
        </SegmentedControl>
      </div>
    </Stack>
  </div>
));
