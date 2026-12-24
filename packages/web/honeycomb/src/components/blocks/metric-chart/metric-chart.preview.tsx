import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { BlockStage, BlockStates } from '../../../fixtures/block-states';
import { savedFilterChart, type SavedFilterChartState } from '../../../fixtures/insights-charts';
import { TimeSeries } from '../../data/time-series/time-series';
import { MetricChart } from './metric-chart';
import { blockPreviewStyles } from '../block/block.preview.css';

export const nav: NavPath = 'Blocks/Chart';

const states: SavedFilterChartState[] = ['populated', 'sparse', 'alert-firing', 'by-project'];
const label = (state: SavedFilterChartState) =>
  state === 'by-project' ? 'Requests by project' : 'Checkout · p95 latency';

function Chart({ state, headline = true }: { state: SavedFilterChartState; headline?: boolean }) {
  const { chart, ...head } = savedFilterChart(state);
  return (
    <MetricChart {...(headline ? head : {})}>
      <TimeSeries {...chart} />
    </MetricChart>
  );
}

export const Playground = createPreview({
  controls: defineControls({
    state: { type: 'radio', options: states, default: 'populated' },
    headline: { type: 'boolean', default: true },
    variant: { type: 'radio', options: ['open', 'panel', 'tray'], default: 'panel' },
    wide: { type: 'boolean', default: false },
  }),
  render: values => (
    <div className={blockPreviewStyles.page}>
      <BlockStage
        label={label(values.state)}
        size={values.wide ? 'full' : 'm'}
        variant={values.variant}
      >
        <Chart state={values.state} headline={values.headline} />
      </BlockStage>
    </div>
  ),
});

export const Charts = createPreview(() => (
  <div className={blockPreviewStyles.page}>
    <div className={blockPreviewStyles.stack}>
      {states.map(state => (
        <BlockStage key={state} label={label(state)} size="m">
          <Chart state={state} />
        </BlockStage>
      ))}
    </div>
  </div>
));

export const States = createPreview(() => (
  <BlockStates
    label="Checkout · p95 latency"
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
      {
        kind: 'empty',
        icon: false,
        text: 'No requests yet. This chart fills in once a project reports usage.',
      },
      {
        kind: 'unavailable',
        text: 'The saved filter “Checkout” was deleted.',
        action: 'Swap block',
      },
      {
        kind: 'unavailable',
        text: 'The owner of “Checkout” made it private, so only they can see it.',
        action: 'Swap block',
      },
      {
        kind: 'no-access',
        text: 'You don’t have access to storefront-api / production. An organization admin can change that.',
      },
    ]}
  />
));

export const EdgeContent = createPreview(() => {
  const { chart } = savedFilterChart('alert-firing');
  return (
    <div className={blockPreviewStyles.page}>
      <div className={blockPreviewStyles.stack}>
        <BlockStage label="Checkout · p95 latency">
          <MetricChart
            headline={{
              value: '1,204.8s',
              change: '↑ 1,180%',
              tone: 'danger',
              caption: 'vs the previous 90 days, which had far less traffic',
            }}
            status={{ tone: 'danger', label: 'Alert firing since 13 Nov' }}
          >
            <TimeSeries {...chart} height={120} />
          </MetricChart>
        </BlockStage>
        <BlockStage label="Checkout · p95 latency" size="m">
          <MetricChart status={{ tone: 'danger', label: 'Alert firing' }}>
            <TimeSeries {...chart} />
          </MetricChart>
        </BlockStage>
      </div>
    </div>
  );
});
