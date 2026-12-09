import { createPreview, defineControls, type NavPath } from 'react-foundry';
import {
  activityFeedLabels,
  activityPage,
  activityPageFilters,
  activityPageFor,
} from '../../../fixtures/activity-page';
import { ActivityFeed } from './activity-feed';
import { blockPreviewStyles } from '../block/block.preview.css';

export const nav: NavPath = 'Blocks/ActivityFeed';

const noop = () => undefined;

/** Figma's Activity feed at the Article column's width. `off` is the Alerts filter with alerts turned off. */
export const Playground = createPreview({
  controls: defineControls({
    state: {
      type: 'radio',
      options: ['populated', 'loading', 'empty', 'error'],
      default: 'populated',
    },
    filter: { type: 'radio', options: activityPageFilters, default: 'all' },
    nothingNeedsAttention: { type: 'boolean', default: false },
    off: { type: 'boolean', default: false },
  }),
  render: values => {
    const { attention, groups } = activityPageFor(values.filter);
    return (
      <div className={blockPreviewStyles.page}>
        <div style={{ width: '47.5rem' }}>
          <ActivityFeed
            state={values.state}
            attention={values.nothingNeedsAttention ? [] : attention}
            groups={groups}
            off={
              values.off
                ? {
                    message: activityPage.off.message,
                    action: { label: activityPage.off.turnOn, onClick: noop },
                  }
                : undefined
            }
            onRetry={noop}
            labels={activityFeedLabels}
          />
        </div>
      </div>
    );
  },
});

export const EdgeContent = createPreview(() => (
  <div className={blockPreviewStyles.page}>
    <div style={{ width: '22.5rem' }}>
      <ActivityFeed
        groups={[
          {
            label: 'Today',
            entries: [
              {
                id: 'long',
                icon: 'x-circle',
                title:
                  'storefront-platform-engineering-users subgraph didn’t compose on the long-lived staging target',
                subtitle: 'acme-storefront-platform-engineering / staging-long-lived · Sam Rivera',
                time: '14:10',
                status: { tone: 'danger', label: 'Failing' },
                unseen: true,
                href: '#long',
              },
              { id: 'plain', icon: 'users', title: 'An entry that goes nowhere', time: '09:00' },
            ],
          },
        ]}
        labels={activityFeedLabels}
      />
    </div>
  </div>
));
