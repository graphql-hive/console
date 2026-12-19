import { GraphQlOperationType } from '@/gql/graphql';
import { savedFilterToSearchParams } from './search-params';

const base = {
  id: 'view-1',
  filters: {
    operationHashes: [],
    clientFilters: [],
    dateRange: null,
    excludeOperations: false,
    excludeClientFilters: false,
  },
};

describe('savedFilterToSearchParams', () => {
  it('maps empty dimensions to undefined keys, so a spread over the previous search clears them', () => {
    const params = savedFilterToSearchParams(base);
    expect(params.operations).toBeUndefined();
    expect(params.clients).toBeUndefined();
    expect(params.fields).toBeUndefined();
    // The key itself must be there, or the spread would keep the previous view's type.
    expect(params).toHaveProperty('operationTypes', undefined);
    expect(params.viewId).toBe('view-1');
  });

  it('maps schema coordinates and operation types to their URL keys', () => {
    const params = savedFilterToSearchParams({
      ...base,
      filters: {
        ...base.filters,
        schemaCoordinates: ['Query.me', 'User.name'],
        operationTypes: [GraphQlOperationType.Mutation],
      },
    });
    expect(params.fields).toEqual(['Query.me', 'User.name']);
    expect(params.operationTypes).toEqual(['mutation']);
  });

  it('takes nullable exclude flags as the GraphQL result carries them', () => {
    const params = savedFilterToSearchParams({
      ...base,
      filters: { ...base.filters, excludeOperations: null, excludeClientFilters: true },
    });
    expect(params.excludeOperations).toBeUndefined();
    expect(params.excludeClients).toBe(true);
  });

  it('accepts a filter shape without the new keys', () => {
    // Saved filters read by documents that do not select them yet (or legacy rows).
    expect(savedFilterToSearchParams(base).fields).toBeUndefined();
  });
});
