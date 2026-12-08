import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { BlockStage, BlockStates } from '../../../fixtures/block-states';
import { requestsChart } from '../../../fixtures/insights-charts';
import { TimeSeries } from './time-series';
import { blockPreviewStyles } from '../../blocks/block/block.preview.css';

export const nav: NavPath = 'Blocks/Requests';

const views = ['line', 'bars'] as const;
const sizes = ['full', 'm'] as const;

export const Playground = createPreview({
  controls: defineControls({
    view: { type: 'radio', options: [...views], default: 'line' },
    unit: { type: 'radio', options: ['requests', 'minute'], default: 'requests' },
    size: { type: 'radio', options: [...sizes], default: 'full' },
  }),
  render: values => (
    <div className={blockPreviewStyles.page}>
      <BlockStage label="Requests over time" size={values.size}>
        <TimeSeries {...requestsChart(values)} />
      </BlockStage>
    </div>
  ),
});

export const Views = createPreview(() => (
  <div className={blockPreviewStyles.page}>
    <div className={blockPreviewStyles.stack}>
      {sizes.map(size =>
        views.map(view => (
          <BlockStage key={`${size}-${view}`} label="Requests over time" size={size}>
            <TimeSeries {...requestsChart({ view, size })} />
          </BlockStage>
        )),
      )}
    </div>
  </div>
));

export const States = createPreview(() => (
  <BlockStates
    label="Requests over time"
    size="full"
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
  />
));
