import { useState, type ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { latencyChart } from '../../../fixtures/insights-charts';
import { latencyBlockLabels } from '../../../fixtures/labels';
import type { BlockVariant } from '../block/block';
import { LatencyBlock, type LatencyBlockProps, type LatencyView } from './latency-block';
import { blockPreviewStyles } from '../block/block.preview.css';

export const nav: NavPath = 'Blocks/LatencyBlock';

// Holds the view and the card style, as the app would.
function Held({
  state,
  traces = true,
}: Pick<LatencyBlockProps, 'state'> & { traces?: boolean }): ReactElement {
  const [view, setView] = useState<LatencyView>(traces ? 'line' : 'heatmap');
  const [style, setStyle] = useState<BlockVariant>('open');
  return (
    <LatencyBlock
      state={state}
      view={view}
      onViewChange={setView}
      chart={latencyChart({ view, traces })}
      labels={latencyBlockLabels()}
      variant={style}
      onVariantChange={setStyle}
      onRetry={() => {}}
      onEditFilter={() => {}}
    />
  );
}

export const Playground = createPreview({
  controls: defineControls({
    state: {
      type: 'radio',
      options: ['populated', 'loading', 'error', 'no-access', 'no-data'],
      default: 'populated',
    },
  }),
  render: values => (
    <div className={blockPreviewStyles.page}>
      <Held state={values.state} />
    </div>
  ),
});

/** A target that sends no traces: the heatmap's cells don't link, and its legend says why. */
export const NoTraces = createPreview(() => (
  <div className={blockPreviewStyles.page}>
    <Held traces={false} />
  </div>
));
