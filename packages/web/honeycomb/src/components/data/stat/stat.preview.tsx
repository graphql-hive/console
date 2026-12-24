import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { Row } from '@graphql-hive/honeycomb-primitives';
import { Stat } from './stat';
import { foundationsStyles } from '../../../foundations/foundations.css';
import { dataPreviewStyles } from './stat.preview.css';

export const nav: NavPath = 'Data/Stat';

export const Playground = createPreview({
  controls: defineControls({
    label: { type: 'text', default: 'Requests' },
    value: { type: 'text', default: '1.8M' },
    change: { type: 'text', default: '↑ 4.2%' },
    tone: { type: 'select', options: ['success', 'danger', 'neutral'], default: 'success' },
    caption: { type: 'text', default: 'total served' },
  }),
  render: ({ label, value, change, tone, caption }) => (
    <div className={foundationsStyles.page}>
      <Stat
        label={label}
        value={value}
        change={change || undefined}
        tone={tone}
        caption={caption || undefined}
      />
    </div>
  ),
});

export const Tones = createPreview(() => (
  <div className={foundationsStyles.page}>
    <Row gap={8} align="start" wrap>
      <Stat label="Requests" value="1.8M" change="↑ 4.2%" tone="success" caption="total served" />
      <Stat
        label="Failure rate"
        value="0.42%"
        change="↑ 0.1 pt"
        tone="danger"
        caption="of requests"
      />
      <Stat label="p95 latency" value="212 ms" change="→ 0%" tone="neutral" caption="over 7 days" />
      <Stat label="Errors" value="312" change="↓ 18%" tone="success" caption="fewer is better" />
    </Row>
  </div>
));

export const Parts = createPreview(() => (
  <div className={foundationsStyles.page}>
    <Row gap={8} align="start" wrap>
      <Stat label="Operations" value="48.2M" />
      <Stat label="Operations" value="48.2M" change="↑ 8.1%" tone="success" />
      <Stat label="Operations" value="48.2M" caption="this month" />
      <Stat label="Operations" value="0" change="→ 0%" caption="no traffic yet" />
    </Row>
  </div>
));

export const LongContent = createPreview(() => (
  <div className={foundationsStyles.page}>
    <div className={dataPreviewStyles.squeezed}>
      <Stat
        label="Requests served from the persisted documents store"
        value="1,284,932,104"
        change="↑ 1,204.2% against the week before"
        tone="success"
        caption="across every target in the project"
      />
    </div>
  </div>
));
