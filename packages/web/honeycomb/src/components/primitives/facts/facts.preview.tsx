import { createPreview, type NavPath } from 'react-foundry';
import { Card } from '../card/card';
import { Facts } from './facts';
import { foundationsStyles } from '../../../foundations/foundations.css';

export const nav: NavPath = 'Primitives/Facts';

export const Kinds = createPreview(() => (
  <div className={foundationsStyles.page}>
    <div className={foundationsStyles.narrow}>
      <Card variant="tray">
        <Facts
          items={[
            { label: 'Published by', value: 'ci-publisher' },
            { label: 'Commit', kind: 'code', value: 'a41f9c2' },
            { label: 'Composition', kind: 'status', tone: 'success', value: 'Composable' },
            { label: 'Checks', kind: 'status', tone: 'danger', value: '1 failing' },
            { label: 'Subgraphs', value: 12 },
          ]}
        />
      </Card>
    </div>
  </div>
));

export const LongContent = createPreview(() => (
  <div className={foundationsStyles.page}>
    <div className={foundationsStyles.narrow}>
      <Card variant="tray">
        <Facts
          items={[
            {
              label: 'A label long enough to need a second line',
              value: 'A value that is also long enough to wrap',
            },
            {
              label: 'Schema version',
              kind: 'code',
              value: '5f2c9a41-0d7e-4b3a-9c1e-8a6f2d4b7e90',
            },
            { label: 'Target', value: 'production' },
          ]}
        />
      </Card>
    </div>
  </div>
));
