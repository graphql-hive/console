import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { Row } from '@graphql-hive/honeycomb-primitives';
import {
  latencyBySubgraph,
  requestsByClient,
  trendDown,
  trendNone,
  trendUp,
} from '../../../fixtures/metrics';
import { MetricCard } from './metric-card';
import { foundationsStyles } from '../../../foundations/foundations.css';
import { dataPreviewStyles } from '../stat/stat.preview.css';

export const nav: NavPath = 'Data/MetricCard';

export const Playground = createPreview({
  controls: defineControls({
    type: { type: 'select', options: ['trend', 'breakdown'], default: 'trend' },
    label: { type: 'text', default: 'Operations · 7 days' },
    value: { type: 'text', default: '48.2M' },
    change: { type: 'text', default: '↑ 8.1%' },
    tone: { type: 'select', options: ['success', 'danger', 'neutral'], default: 'success' },
  }),
  render: ({ type, label, value, change, tone }) => (
    <div className={foundationsStyles.page}>
      <div className={dataPreviewStyles.card}>
        {type === 'breakdown' ? (
          <MetricCard type="breakdown" label={label} items={latencyBySubgraph} />
        ) : (
          <MetricCard
            label={label}
            value={value}
            change={change || undefined}
            tone={tone}
            data={trendUp}
          />
        )}
      </div>
    </div>
  ),
});

export const Types = createPreview(() => (
  <div className={foundationsStyles.page}>
    <Row gap={8} align="start" wrap>
      <div className={dataPreviewStyles.card}>
        <MetricCard
          label="Operations · 7 days"
          value="48.2M"
          change="↑ 8.1%"
          tone="success"
          data={trendUp}
        />
      </div>
      <div className={dataPreviewStyles.card}>
        <MetricCard type="breakdown" label="p95 latency by subgraph" items={latencyBySubgraph} />
      </div>
    </Row>
  </div>
));

export const EdgeContent = createPreview(() => (
  <div className={foundationsStyles.page}>
    <Row gap={8} align="start" wrap>
      <div className={dataPreviewStyles.card}>
        <MetricCard
          label="Failed requests · 7 days"
          value="1,204"
          change="↑ 31%"
          tone="danger"
          data={trendDown}
        />
      </div>
      <div className={dataPreviewStyles.card}>
        <MetricCard label="Operations · 7 days" value="0" data={trendNone} />
      </div>
      <div className={dataPreviewStyles.card}>
        <MetricCard
          type="breakdown"
          label="Requests by client, with a label too long for the card"
          items={requestsByClient}
        />
      </div>
      <div className={dataPreviewStyles.card}>
        <MetricCard
          type="breakdown"
          label="Requests by client"
          items={requestsByClient.slice(0, 1)}
        />
      </div>
    </Row>
  </div>
));
