import { useState, type ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { requestsChart } from '../../../fixtures/insights-charts';
import { requestsBlockLabels } from '../../../fixtures/labels';
import type { BlockVariant } from '../block/block';
import {
  RequestsBlock,
  type RequestsBlockProps,
  type RequestsUnit,
  type RequestsView,
} from './requests-block';
import { blockPreviewStyles } from '../block/block.preview.css';

export const nav: NavPath = 'Blocks/RequestsBlock';

// Holds the unit, the view and the card style, as the app would.
function Held({
  state,
  title,
}: Pick<RequestsBlockProps, 'state'> & { title?: string }): ReactElement {
  const [unit, setUnit] = useState<RequestsUnit>('requests');
  const [view, setView] = useState<RequestsView>('line');
  const [style, setStyle] = useState<BlockVariant>('panel');
  return (
    <RequestsBlock
      state={state}
      unit={unit}
      onUnitChange={setUnit}
      view={view}
      onViewChange={setView}
      chart={requestsChart({ unit, view })}
      labels={requestsBlockLabels(title)}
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

/** The same block on a client's page, under another name. */
export const Activity = createPreview(() => (
  <div className={blockPreviewStyles.page}>
    <Held title="Activity" />
  </div>
));
