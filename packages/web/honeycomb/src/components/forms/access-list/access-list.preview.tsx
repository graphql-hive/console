import { useState, type ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { accessListLabels, selectedAccess } from '../../../fixtures/membership';
import { useAccessFinder } from '../../../fixtures/use-access-finder';
import { AccessList, type AccessGrant } from './access-list';
import { foundationsStyles } from '../../../foundations/foundations.css';

export const nav: NavPath = 'Forms/AccessList';

function Held({ empty }: { empty: boolean }): ReactElement {
  const [grants, setGrants] = useState<readonly AccessGrant[]>(empty ? [] : selectedAccess);
  const finder = useAccessFinder(grant =>
    setGrants(now => [...now.filter(other => other.id !== grant.id), grant]),
  );
  return (
    <div style={{ width: '32.5rem' }}>
      <AccessList
        items={grants}
        onEdit={() => finder.onOpenChange(true)}
        onRemove={id => setGrants(now => now.filter(grant => grant.id !== id))}
        finder={finder}
        labels={accessListLabels}
      />
    </div>
  );
}

/** Figma's AccessList, `state = list` and `empty`. Add access opens the AccessFinder. */
export const Playground = createPreview({
  controls: defineControls({ empty: { type: 'boolean', default: false } }),
  render: values => (
    <div className={foundationsStyles.page}>
      <Held key={String(values.empty)} empty={values.empty} />
    </div>
  ),
});

export const EdgeContent = createPreview(() => (
  <div className={foundationsStyles.page}>
    <div style={{ width: '22.5rem' }}>
      <AccessList
        items={[
          {
            id: 'long',
            path: 'acme-storefront-platform-engineering › staging-long-lived',
            scope: 'accounts, billing, search, inventory, recommendations, reviews',
          },
        ]}
        onRemove={() => {}}
        finder={{
          label: 'Add access',
          open: false,
          onOpenChange: () => {},
          search: {
            label: '',
            placeholder: '',
            clearLabel: '',
            value: '',
            onValueChange: () => {},
          },
          list: { title: 'projects', rows: [], onRowChoose: () => {}, labels: { retry: 'Retry' } },
          labels: { cancel: 'Cancel' },
        }}
        labels={accessListLabels}
      />
    </div>
  </div>
));
