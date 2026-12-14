import { useState, type ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { latencyStats, trafficStats } from '../../../fixtures/insights';
import { statsBlockLabels } from '../../../fixtures/labels';
import { statsNoData } from '../../../fixtures/stats';
import type { BlockVariant } from '../block/block';
import { StatsBlock, type StatsBlockProps } from './stats-block';
import { blockPreviewStyles } from '../block/block.preview.css';

export const nav: NavPath = 'Blocks/StatsBlock';

// Holds the card style, as the app would.
function Held(props: Omit<StatsBlockProps, 'variant' | 'onVariantChange'>): ReactElement {
  const [style, setStyle] = useState<BlockVariant>('tray');
  return <StatsBlock {...props} variant={style} onVariantChange={setStyle} onRetry={() => {}} />;
}

export const Playground = createPreview({
  controls: defineControls({
    state: {
      type: 'radio',
      options: ['populated', 'loading', 'error', 'no-access'],
      default: 'populated',
    },
    noData: { type: 'boolean', default: false },
    meta: { type: 'boolean', default: false },
  }),
  render: values => (
    <div className={blockPreviewStyles.page}>
      <Held
        state={values.state}
        items={values.noData ? statsNoData : trafficStats}
        meta={values.meta ? 'last 7 days' : undefined}
        labels={statsBlockLabels('Traffic')}
      />
    </div>
  ),
});

/** The style is fixed where the caller passes no `onVariantChange`: there is no pencil. */
export const FixedStyle = createPreview(() => (
  <div className={blockPreviewStyles.page}>
    <StatsBlock items={latencyStats} labels={statsBlockLabels('Latency & errors')} />
  </div>
));
