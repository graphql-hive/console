import { createPreview, defineControls, type NavPath } from 'react-foundry';
import {
  collectedOperationsChart,
  instanceOperationsLabels,
  instanceOrganizations,
} from '../../../fixtures/manage-instance';
import { InstanceOperationsBlock } from './instance-operations-block';
import { blockPreviewStyles } from '../block/block.preview.css';

export const nav: NavPath = 'Blocks/InstanceOperationsBlock';

const total = instanceOrganizations.reduce(
  (sum, organization) => sum + organization.collectedOperations,
  0,
);

const periods = { 'last 7 days': 7, 'last 30 days': 30, 'last 24 hours': 1 } as const;

export const Playground = createPreview({
  layout: 'fullscreen',
  controls: defineControls({
    state: {
      type: 'radio',
      options: ['populated', 'no-data', 'loading', 'error'],
      default: 'populated',
    },
    period: {
      type: 'radio',
      options: ['last 7 days', 'last 30 days', 'last 24 hours'],
      default: 'last 7 days',
    },
  }),
  render: values => (
    <div className={blockPreviewStyles.page}>
      <InstanceOperationsBlock
        state={values.state}
        period={values.period}
        chart={collectedOperationsChart(
          (total * periods[values.period]) / 7,
          periods[values.period],
          values.period,
        )}
        labels={instanceOperationsLabels}
        onRetry={() => {}}
      />
    </div>
  ),
});
