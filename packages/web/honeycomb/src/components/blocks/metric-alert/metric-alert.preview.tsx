import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { BlockStage, BlockStates } from '../../../fixtures/block-states';
import { alertFlapping, alertStates } from '../../../fixtures/metric-alerts';
import { MetricAlert } from './metric-alert';
import { blockPreviewStyles } from '../block/block.preview.css';

export const nav: NavPath = 'Blocks/MetricAlert';

const label = 'p95 latency over 800 ms';

export const Playground = createPreview({
  controls: defineControls({
    state: { type: 'select', options: Object.keys(alertStates), default: 'firing' },
    variant: { type: 'radio', options: ['open', 'panel', 'tray'], default: 'panel' },
  }),
  render: values => (
    <div className={blockPreviewStyles.page}>
      <BlockStage label={label} variant={values.variant}>
        <MetricAlert {...alertStates[values.state]!} />
      </BlockStage>
    </div>
  ),
});

export const AlertStates = createPreview(() => (
  <div className={blockPreviewStyles.page}>
    <div className={blockPreviewStyles.wrap}>
      {Object.entries(alertStates).map(([state, props]) => (
        <BlockStage key={state} label={label}>
          <MetricAlert {...props} />
        </BlockStage>
      ))}
    </div>
  </div>
));

export const States = createPreview(() => (
  <BlockStates
    label={label}
    layout="wrap"
    skeleton="stat"
    states={[
      {
        kind: 'unavailable',
        text: 'The alert rule “p95 latency over 800 ms” was deleted.',
        action: 'Swap block',
      },
      { kind: 'no-access', text: 'You don’t have access to storefront-api / production.' },
      'loading',
      'error',
    ]}
  />
));

export const EdgeContent = createPreview(() => (
  <div className={blockPreviewStyles.page}>
    <BlockStage label={label}>
      <MetricAlert {...alertFlapping} />
    </BlockStage>
  </div>
));
