import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { Legend } from './legend';
import { foundationsStyles } from '../../../foundations/foundations.css';

export const nav: NavPath = 'Data/Legend';

export const Playground = createPreview({
  controls: defineControls({
    note: { type: 'text', default: 'The weekend dip is normal for this target.' },
  }),
  render: ({ note }) => (
    <div className={foundationsStyles.page}>
      <Legend
        items={[
          { label: 'Requests', color: 'accent' },
          { label: 'Failed', color: 'danger' },
        ]}
        note={note || undefined}
      />
    </div>
  ),
});

export const Colors = createPreview(() => (
  <div className={foundationsStyles.page}>
    <div className={foundationsStyles.column}>
      <Legend
        items={[
          { label: 'p95', color: 'accent' },
          { label: 'p99', color: 'muted' },
        ]}
      />
      <Legend
        items={[
          { label: 'storefront-api', color: 1 },
          { label: 'checkout-gateway', color: 2 },
          { label: 'inventory', color: 3 },
          { label: 'notifications', color: 4 },
          { label: 'search', color: 5 },
          { label: 'partner-api', color: 6 },
          { label: 'Other', color: 'other' },
        ]}
        note="Seven series wrap onto a second line in a narrow column."
      />
    </div>
  </div>
));
