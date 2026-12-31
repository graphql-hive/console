import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { BlockStage, BlockStates } from '../../../fixtures/block-states';
import { usageChart, usageHeadline, usageRanges, usageStateNames } from '../../../fixtures/usage';
import { TimeSeries } from '../../data/time-series/time-series';
import { FilterMenu } from '../../filters/filter-menu/filter-menu';
import { PlanUsage } from './plan-usage';
import { blockPreviewStyles } from '../block/block.preview.css';

export const nav: NavPath = 'Blocks/PlanUsage';

const label = 'Usage against your plan';
const range = {
  name: 'Range',
  value: 'This month',
  panel: { kind: 'menu', content: <FilterMenu label="Range" items={usageRanges} /> },
} as const;

export const Playground = createPreview({
  controls: defineControls({
    state: { type: 'select', options: usageStateNames, default: 'populated' },
    size: { type: 'radio', options: ['m', 's'], default: 'm' },
  }),
  render: ({ state, size }) => (
    <div className={blockPreviewStyles.page}>
      <BlockStage label={label} size={size}>
        <PlanUsage {...usageHeadline(state)} size={size} range={range}>
          <TimeSeries {...usageChart(state)} />
        </PlanUsage>
      </BlockStage>
    </div>
  ),
});

export const Medium = createPreview(() => (
  <div className={blockPreviewStyles.page}>
    <div className={blockPreviewStyles.stack}>
      {usageStateNames.map(state => (
        <BlockStage key={state} label={label} size="m">
          <PlanUsage {...usageHeadline(state)} range={range}>
            <TimeSeries {...usageChart(state)} />
          </PlanUsage>
        </BlockStage>
      ))}
    </div>
  </div>
));

export const Small = createPreview(() => (
  <div className={blockPreviewStyles.page}>
    <div className={blockPreviewStyles.wrap}>
      {usageStateNames.map(state => (
        <BlockStage key={state} label={label}>
          <PlanUsage {...usageHeadline(state)} size="s" />
        </BlockStage>
      ))}
    </div>
  </div>
));

export const States = createPreview(() => (
  <BlockStates
    label={label}
    size="m"
    skeleton="stat"
    states={[
      'loading',
      'error',
      { kind: 'no-access', text: 'You don’t have permission to see billing and usage.' },
    ]}
  />
));

export const EdgeContent = createPreview(() => (
  <div className={blockPreviewStyles.page}>
    <div className={blockPreviewStyles.wrap}>
      <BlockStage label={label}>
        <PlanUsage
          size="s"
          value="1,204.8M"
          caption="1,204.8M of 2,000M operations"
          change="reaches the limit around 25 November, then pauses"
          tone="danger"
        />
      </BlockStage>
      <BlockStage label={label}>
        <PlanUsage size="s" value="53%" />
      </BlockStage>
    </div>
  </div>
));
