import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { Row } from '@graphql-hive/honeycomb-primitives';
import { trendDown, trendNone, trendSteady, trendUp } from '../../../fixtures/metrics';
import { Sparkline } from './sparkline';
import { foundationsStyles } from '../../../foundations/foundations.css';
import { dataPreviewStyles } from '../stat/stat.preview.css';

export const nav: NavPath = 'Data/Sparkline';

const trends = { up: trendUp, flat: trendNone, down: trendDown };

export const Playground = createPreview({
  controls: defineControls({
    trend: { type: 'select', options: ['up', 'flat', 'down'], default: 'up' },
    fill: { type: 'select', options: ['none', 'area'], default: 'none' },
    tone: { type: 'select', options: ['default', 'muted'], default: 'default' },
    endDot: { type: 'boolean', default: false },
    label: { type: 'text', default: 'Requests over 7 days, rising' },
  }),
  render: ({ trend, fill, tone, endDot, label }) => (
    <div className={foundationsStyles.page}>
      <Sparkline
        data={trends[trend]}
        fill={fill}
        tone={tone}
        endDot={endDot}
        label={label || undefined}
      />
    </div>
  ),
});

export const Variants = createPreview(() => (
  <div className={foundationsStyles.page}>
    <div className={dataPreviewStyles.rows}>
      {(['default', 'muted'] as const).map(tone => (
        <Row key={tone} gap={8} align="start" wrap>
          <Sparkline data={trendUp} tone={tone} />
          <Sparkline data={trendUp} tone={tone} fill="area" />
          <Sparkline data={trendDown} tone={tone} endDot />
          <Sparkline data={trendDown} tone={tone} fill="area" endDot />
          <Sparkline data={trendNone} tone={tone} />
        </Row>
      ))}
    </div>
  </div>
));

export const EdgeData = createPreview(() => (
  <div className={foundationsStyles.page}>
    <Row gap={8} align="start" wrap>
      <Sparkline data={[4, 9]} endDot label="Two points" />
      <Sparkline data={[7]} label="One point" />
      <Sparkline data={trendSteady} label="The same value all week" />
      <Sparkline data={[0, 0, 0, 0, 0, 0, 90, 0, 0]} fill="area" label="One spike" />
    </Row>
  </div>
));

export const Widths = createPreview(() => (
  <div className={foundationsStyles.page}>
    <div className={dataPreviewStyles.rows}>
      <Sparkline data={trendUp} width={48} />
      <Sparkline data={trendUp} width={160} fill="area" endDot />
      <div className={dataPreviewStyles.stretch}>
        <Sparkline data={trendUp} width="fill" fill="area" endDot />
      </div>
    </div>
  </div>
));
