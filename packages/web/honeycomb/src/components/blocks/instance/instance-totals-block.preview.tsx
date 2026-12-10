import { createPreview, defineControls, type NavPath } from 'react-foundry';
import {
  formatCount,
  instanceOrganizations,
  instanceTotals,
  instanceTotalsLabels,
} from '../../../fixtures/manage-instance';
import { InstanceTotalsBlock } from './instance-totals-block';
import { blockPreviewStyles } from '../block/block.preview.css';

export const nav: NavPath = 'Blocks/InstanceTotalsBlock';

const items = instanceTotals.map(({ id, label }) => ({
  label,
  value: formatCount(
    id === 'organizations'
      ? instanceOrganizations.length
      : instanceOrganizations.reduce((sum, organization) => sum + organization[id], 0),
  ),
}));

export const Playground = createPreview({
  layout: 'fullscreen',
  controls: defineControls({
    state: { type: 'radio', options: ['populated', 'loading'], default: 'populated' },
    variant: { type: 'radio', options: ['tray', 'panel', 'open'], default: 'tray' },
  }),
  render: values => (
    <div className={blockPreviewStyles.page}>
      <InstanceTotalsBlock
        state={values.state}
        variant={values.variant}
        period="last 7 days"
        items={items}
        labels={instanceTotalsLabels}
      />
    </div>
  ),
});
