import type { FilterSelection } from '@/components/ui/filters/filter-dropdown/types';
import { GraphQlOperationType } from '@/gql/graphql';
import { stripNullValues } from '@/lib/route-utils';

/** Operation types as the Insights URL spells them (the same ids the traces filter uses). */
export type InsightsOperationType = 'query' | 'mutation';

const API_OPERATION_TYPE: Record<InsightsOperationType, GraphQlOperationType> = {
  query: GraphQlOperationType.Query,
  mutation: GraphQlOperationType.Mutation,
};

/** URL operation types to the API enum. */
export function toApiOperationTypes(
  types: readonly InsightsOperationType[] | undefined,
): GraphQlOperationType[] {
  return (types ?? []).map(type => API_OPERATION_TYPE[type]);
}

/** API enum values to URL operation types; `undefined` when empty so the URL key is stripped. */
export function fromApiOperationTypes(
  types: readonly GraphQlOperationType[] | null | undefined,
): InsightsOperationType[] | undefined {
  const urlTypes = (Object.keys(API_OPERATION_TYPE) as InsightsOperationType[]).filter(type =>
    types?.includes(API_OPERATION_TYPE[type]),
  );
  return urlTypes.length > 0 ? urlTypes : undefined;
}

/** Convert operation filter selections to URL search param format. */
export function selectionsToOperations(selections: FilterSelection[]): string[] | undefined {
  return selections.length > 0 ? selections.map(s => s.id ?? s.name) : undefined;
}

/** Convert client filter selections to URL search param format. */
export function selectionsToClients(selections: FilterSelection[]) {
  return selections.length > 0
    ? selections.map(s => stripNullValues({ name: s.name, versions: s.values }))
    : undefined;
}

/**
 * A saved filter's `filters` as any document selects it: the GraphQL result node, a
 * `SavedFilterView`, or the hand-written shapes the alert panels receive. Nullable flags are
 * accepted as-is so callers never have to re-map the object before passing it on.
 */
export type SavedFilterFilters = {
  operationHashes: readonly string[];
  clientFilters: ReadonlyArray<{ name: string; versions?: readonly string[] | null }>;
  dateRange?: { from: string; to: string } | null;
  excludeOperations?: boolean | null;
  excludeClientFilters?: boolean | null;
  schemaCoordinates?: readonly string[];
  operationTypes?: readonly GraphQlOperationType[];
};

/** Build insights search params from a saved filter (or any object with the same shape). */
export function savedFilterToSearchParams(filter: { id: string; filters: SavedFilterFilters }) {
  return {
    operations:
      filter.filters.operationHashes.length > 0 ? [...filter.filters.operationHashes] : undefined,
    clients:
      filter.filters.clientFilters.length > 0
        ? filter.filters.clientFilters.map(c =>
            stripNullValues({ name: c.name, versions: c.versions ? [...c.versions] : null }),
          )
        : undefined,
    excludeOperations: filter.filters.excludeOperations || undefined,
    excludeClients: filter.filters.excludeClientFilters || undefined,
    fields: filter.filters.schemaCoordinates?.length
      ? [...filter.filters.schemaCoordinates]
      : undefined,
    // Always present, even when empty: applying a view merges over the current search, and a
    // missing key would leave the previous view's type in place.
    operationTypes: fromApiOperationTypes(filter.filters.operationTypes),
    from: filter.filters.dateRange?.from,
    to: filter.filters.dateRange?.to,
    viewId: filter.id,
  };
}
