import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { activityEvents, activityEventsEdge } from '../../../fixtures/activity-list';
import { BlockStage, BlockStates } from '../../../fixtures/block-states';
import { ActivityList } from './activity-list';
import { blockPreviewStyles } from '../block/block.preview.css';

export const nav: NavPath = 'Blocks/ActivityList';

const label = 'Activity';
const footer = { href: '#/acme/activity', children: 'All activity' };

export const Playground = createPreview({
  controls: defineControls({
    variant: { type: 'radio', options: ['open', 'panel', 'tray'], default: 'panel' },
    narrow: { type: 'boolean', default: false },
  }),
  render: values => (
    <div className={blockPreviewStyles.page}>
      <BlockStage
        label={label}
        size={values.narrow ? 's' : 'm'}
        variant={values.variant}
        footer={footer}
      >
        <ActivityList items={values.narrow ? activityEvents.slice(0, 4) : activityEvents} />
      </BlockStage>
    </div>
  ),
});

export const Sizes = createPreview(() => (
  <div className={blockPreviewStyles.page}>
    <div className={blockPreviewStyles.stack}>
      <BlockStage label={label} size="m" footer={footer}>
        <ActivityList items={activityEvents} />
      </BlockStage>
      <BlockStage label={label} footer={footer}>
        <ActivityList items={activityEvents.slice(0, 4)} />
      </BlockStage>
    </div>
  </div>
));

export const States = createPreview(() => (
  <BlockStates
    label={label}
    size="m"
    states={[
      'loading',
      'error',
      { kind: 'empty', icon: false, text: 'Nothing has happened in the last 7 days.' },
    ]}
  />
));

export const EdgeContent = createPreview(() => (
  <div className={blockPreviewStyles.page}>
    <div className={blockPreviewStyles.stack}>
      <BlockStage label={label} size="m">
        <ActivityList items={activityEventsEdge} />
      </BlockStage>
      <BlockStage label={label}>
        <ActivityList items={activityEventsEdge} />
      </BlockStage>
    </div>
  </div>
));
