import { createPreview, type NavPath } from 'react-foundry';
import { formatCount, operations } from '../../../fixtures/operations';
import { OperationList } from './operation-list';
import { foundationsStyles } from '../../../foundations/foundations.css';

export const nav: NavPath = 'Data/OperationList';

const total = operations.reduce((sum, row) => sum + row.requests, 0);

const items = [...operations]
  .sort((a, b) => b.requests - a.requests)
  .map(row => ({ hash: row.hash, name: row.name, requests: formatCount(row.requests) }));

const withShares = [...operations]
  .sort((a, b) => b.requests - a.requests)
  .map(row => ({
    hash: row.hash,
    name: row.name,
    requests: formatCount(row.requests),
    share: `${Math.round((row.requests / total) * 100)}%`,
  }));

export const Rows = createPreview(() => (
  <div className={foundationsStyles.page}>
    <div className={foundationsStyles.column}>
      <OperationList items={items} />
    </div>
  </div>
));

export const WithShares = createPreview(() => (
  <div className={foundationsStyles.page}>
    <div className={foundationsStyles.column}>
      <OperationList items={withShares} />
    </div>
  </div>
));

export const Squeezed = createPreview(() => (
  <div className={foundationsStyles.page}>
    <div className={foundationsStyles.narrow}>
      <OperationList items={withShares} />
    </div>
  </div>
));
