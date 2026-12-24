import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { schemaNotifications, usableChannels } from '../../../fixtures/schema-notifications';
import { SchemaNotifications } from './schema-notifications';
import { blockPreviewStyles } from '../block/block.preview.css';

export const nav: NavPath = 'Blocks/SchemaNotifications';

const states = ['list', 'none chosen', 'loading', 'error'] as const;

/** Figma's Schema notifications table. `links` makes each row a link to its channel. */
export const Playground = createPreview({
  controls: defineControls({
    state: { type: 'radio', options: states, default: 'list' },
    links: { type: 'boolean', default: true },
  }),
  render: ({ state, links }) => (
    <div className={blockPreviewStyles.page}>
      <div className={blockPreviewStyles.width.full}>
        <SchemaNotifications
          state={state === 'none chosen' ? 'list' : state}
          channels={
            state === 'none chosen'
              ? []
              : usableChannels.slice(0, 2).map(channel => ({
                  id: channel.id,
                  status: channel.status,
                  name: channel.name,
                  type: channel.type,
                  sendsTo: channel.sendsTo,
                  lastDelivered: channel.lastDelivered,
                  href: links ? '#' : undefined,
                }))
          }
          onRetry={() => {}}
          labels={schemaNotifications.table}
        />
      </div>
    </div>
  ),
});
