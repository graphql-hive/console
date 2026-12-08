import { createPreview, defineControls, type NavPath } from 'react-foundry';
import {
  coordinateUnused,
  coordinateUsagePanelLabels,
  coordinateUsed,
} from '../../../fixtures/coordinates';
import { CoordinateUsagePanel } from './coordinate-usage-panel';
import { coordinateUsagePanelPreviewStyles as styles } from './coordinate-usage-panel.preview.css';

export const nav: NavPath = 'Data/CoordinateUsagePanel';

const empty = {
  title: 'No field selected',
  body: 'Select a field in the schema to see who uses it.',
};

export const Playground = createPreview({
  controls: defineControls({
    state: { type: 'select', options: ['used', 'unused', 'none'], default: 'used' },
    publishedBy: { type: 'boolean', default: true },
    metadata: { type: 'boolean', default: false },
    width: { type: 'select', options: ['panel', 'squeezed'], default: 'panel' },
  }),
  render: ({ state, publishedBy, metadata, width }) => {
    const coordinate = state === 'used' ? coordinateUsed : coordinateUnused;
    return (
      <div className={styles.page}>
        <div className={styles[width]}>
          <CoordinateUsagePanel
            labels={coordinateUsagePanelLabels}
            empty={empty}
            coordinate={
              state === 'none'
                ? undefined
                : {
                    ...coordinate,
                    publishedBy: publishedBy
                      ? {
                          ...coordinate.publishedBy,
                          metadata: metadata ? coordinate.publishedBy.metadata : undefined,
                        }
                      : undefined,
                  }
            }
          />
        </div>
      </div>
    );
  },
});

export const States = createPreview(() => (
  <div className={styles.page}>
    <div className={styles.row}>
      <div className={styles.panel}>
        <CoordinateUsagePanel
          labels={coordinateUsagePanelLabels}
          empty={empty}
          coordinate={coordinateUsed}
        />
      </div>
      <div className={styles.panel}>
        <CoordinateUsagePanel
          labels={coordinateUsagePanelLabels}
          empty={empty}
          coordinate={coordinateUnused}
        />
      </div>
      <div className={styles.panel}>
        <CoordinateUsagePanel labels={coordinateUsagePanelLabels} empty={empty} />
      </div>
    </div>
  </div>
));

export const LongContent = createPreview(() => (
  <div className={styles.page}>
    <div className={styles.squeezed}>
      <CoordinateUsagePanel
        labels={coordinateUsagePanelLabels}
        empty={empty}
        coordinate={{
          ...coordinateUsed,
          name: 'OrganizationMemberConnection.edgesWithAVeryLongFieldNameThatHasToWrap',
          title: 'Deprecated, but 14 clients across three projects still call it every day.',
          clientItems: [
            {
              label: 'A client with a very long name that has to truncate',
              value: '81%',
              share: 0.81,
            },
            ...coordinateUsed.clientItems.slice(1),
          ],
          operationItems: [
            {
              hash: 'c93e',
              name: 'OrganizationSettingsMembersTableWithEveryColumn',
              requests: '7.9K',
            },
            ...coordinateUsed.operationItems.slice(1),
          ],
          publishedBy: {
            subgraph: 'organization-membership',
            note: 'subgraph · line 1,204 of its SDL',
            metadata: ['owner: accounts', 'pii: name', 'tier: internal', 'domain: identity'],
          },
        }}
      />
    </div>
  </div>
));
