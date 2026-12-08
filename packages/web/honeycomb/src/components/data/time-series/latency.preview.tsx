import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { BlockStage, BlockStates } from '../../../fixtures/block-states';
import { latencyChart } from '../../../fixtures/insights-charts';
import { TimeSeries } from './time-series';
import { blockPreviewStyles } from '../../blocks/block/block.preview.css';

export const nav: NavPath = 'Blocks/Latency';

const views = ['line', 'histogram', 'heatmap'] as const;

export const Playground = createPreview({
  controls: defineControls({
    view: { type: 'radio', options: [...views], default: 'line' },
    traces: { type: 'boolean', default: true },
  }),
  render: values => (
    <div className={blockPreviewStyles.page}>
      <BlockStage label="Latency" size="m">
        <TimeSeries {...latencyChart(values)} />
      </BlockStage>
    </div>
  ),
});

export const Views = createPreview(() => (
  <div className={blockPreviewStyles.page}>
    <div className={blockPreviewStyles.stack}>
      {views.map(view => (
        <BlockStage key={view} label="Latency" size="m">
          <TimeSeries {...latencyChart({ view })} />
        </BlockStage>
      ))}
    </div>
  </div>
));

export const States = createPreview(() => (
  <BlockStates
    label="Latency"
    size="m"
    skeleton="chart"
    states={[
      'loading',
      'error',
      {
        kind: 'empty',
        icon: false,
        text: 'No operations matched this filter in the last 7 days.',
        action: 'Edit filter and range',
      },
    ]}
  >
    <BlockStage label="Latency" size="m">
      <TimeSeries {...latencyChart({ view: 'heatmap', traces: false })} />
    </BlockStage>
  </BlockStates>
));
