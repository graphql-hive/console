import type { FactEntry } from '../components/primitives/facts/facts';

export type OperationDetails = { name: string; facts: FactEntry[] };

/** Three operations a list offers, with the details the Side panel shows for each. */
export const operationDetails: OperationDetails[] = [
  {
    name: 'GetProductById',
    facts: [
      { label: 'Kind', value: 'query', kind: 'label' },
      { label: 'Hash', value: '9f3c2a71', kind: 'code' },
      { label: 'Requests', value: '1.2M' },
      { label: 'p95', value: '182 ms' },
      { label: 'Status', value: 'Healthy', kind: 'status', tone: 'success' },
    ],
  },
  {
    name: 'SearchProducts',
    facts: [
      { label: 'Kind', value: 'query', kind: 'label' },
      { label: 'Hash', value: '41be07d9', kind: 'code' },
      { label: 'Requests', value: '864K' },
      { label: 'p95', value: '640 ms' },
      { label: 'Status', value: 'Slow', kind: 'status', tone: 'warning' },
    ],
  },
  {
    name: 'AddToCart',
    facts: [
      { label: 'Kind', value: 'mutation', kind: 'label' },
      { label: 'Hash', value: 'c07d19e2', kind: 'code' },
      { label: 'Requests', value: '212K' },
      { label: 'p95', value: '96 ms' },
      { label: 'Status', value: 'Failing', kind: 'status', tone: 'danger' },
    ],
  },
];

export const operationDetailsEdge: OperationDetails = {
  name: 'GetStorefrontProductRecommendationsForSignedInCustomerWithInventoryAndRegionalPricing',
  facts: Array.from({ length: 18 }, (_, index) => ({
    label: `Client ${index + 1}`,
    value: `${(18 - index) * 12}K requests`,
  })),
};
