import { createPreview, type NavPath } from 'react-foundry';
import { ReviewRows } from './review-rows';
import { foundationsStyles } from '../../../foundations/foundations.css';

export const nav: NavPath = 'Forms/ReviewRows';

export const Rows = createPreview(() => (
  <div className={foundationsStyles.page}>
    <div className={foundationsStyles.wide}>
      <ReviewRows
        items={[
          { label: 'Name', value: 'Schema reviewer' },
          { label: 'Description', value: 'Approves schema checks and proposals.' },
          { label: 'Permissions', value: '6 permissions in Schema, 2 in Checks' },
          { label: 'Applies to', value: 'All projects' },
        ]}
      />
    </div>
  </div>
));

export const LongContent = createPreview(() => (
  <div className={foundationsStyles.page}>
    <div className={foundationsStyles.narrow}>
      <ReviewRows
        items={[
          {
            label: 'Description',
            value:
              'Approves schema checks and proposals for every target in the storefront project, and can publish to staging but not to production.',
          },
          {
            label: 'Webhook URL',
            value:
              'https://hooks.example.com/services/T0001/B0002/a-very-long-token-with-no-spaces',
          },
          { label: 'Members', value: 'None yet' },
        ]}
      />
    </div>
  </div>
));
