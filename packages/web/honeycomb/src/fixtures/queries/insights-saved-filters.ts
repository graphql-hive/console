import { graphql } from '../__generated__';
import type { InsightsFilterConfigurationInput, SavedFiltersQuery } from '../__generated__/graphql';
import type { StatGroupEntry } from '../../components/blocks/stat-group/stat-group';
import type { DateRangeText } from '../../components/filters/date-range-menu/date-range-menu';
import { rangeLabel } from '../dates';
import { insightsPageWords } from '../insights-pages';
import type { SavedFilterRow } from '../tables';
import { longDateOf } from './format';
import type { InsightsFilterValues } from './insights';

/** The filters saved on a target that the viewer can see, and what they may do with them. */
export const SavedFiltersDocument = graphql(`
  query SavedFilters($target: TargetReferenceInput!) {
    target(reference: $target) {
      id
      viewerCanCreateSavedFilter
      viewerCanShareSavedFilter
      savedFilters(first: 100) {
        edges {
          node {
            id
            name
            visibility
            viewsCount
            usedByAlertRulesCount
            viewerCanUpdate
            viewerCanDelete
            createdAt
            updatedAt
            filters {
              operationHashes
              excludeOperations
              excludeClientFilters
              schemaCoordinates
              clientFilters {
                name
              }
              dateRange {
                from
                to
              }
            }
          }
        }
      }
    }
  }
`);

export const CreateSavedFilterDocument = graphql(`
  mutation CreateSavedFilter($input: CreateSavedFilterInput!) {
    createSavedFilter(input: $input) {
      error {
        message
      }
      ok {
        savedFilter {
          id
          name
        }
      }
    }
  }
`);

export const UpdateSavedFilterDocument = graphql(`
  mutation UpdateSavedFilter($input: UpdateSavedFilterInput!) {
    updateSavedFilter(input: $input) {
      error {
        message
      }
      ok {
        savedFilter {
          id
          name
        }
      }
    }
  }
`);

export const DeleteSavedFilterDocument = graphql(`
  mutation DeleteSavedFilter($input: DeleteSavedFilterInput!) {
    deleteSavedFilter(input: $input) {
      error {
        message
      }
      ok {
        deletedId
      }
    }
  }
`);

type Target = NonNullable<SavedFiltersQuery['target']>;
export type SavedFilterNode = Target['savedFilters']['edges'][number]['node'];
type Configuration = {
  operationHashes: readonly string[];
  schemaCoordinates: readonly string[];
  clientFilters: readonly { name: string }[];
  dateRange?: DateRangeText | null;
  excludeOperations?: boolean | null;
  excludeClientFilters?: boolean | null;
};

/** The operations and clients a period has, which a filter that leaves some out is read against. */
type Offered = {
  operations: readonly { value: string }[];
  clients: readonly { value: string }[];
};

const week: DateRangeText = { from: 'now-7d', to: 'now' };

const pick = (
  named: readonly string[],
  except: boolean | null | undefined,
  offered: readonly { value: string }[] | undefined,
) =>
  except && offered
    ? offered.map(option => option.value).filter(value => !named.includes(value))
    : [...named];

/**
 * What a saved filter narrows the Insights pages to. One that leaves operations or clients out
 * becomes everything else the period has, since the bar only holds what is picked.
 */
export const toInsightsFilters = (saved: Configuration, offered?: Offered) => ({
  operations: pick(saved.operationHashes, saved.excludeOperations, offered?.operations),
  clients: pick(
    saved.clientFilters.map(client => client.name),
    saved.excludeClientFilters,
    offered?.clients,
  ),
  field: saved.schemaCoordinates[0] ?? '',
  range: saved.dateRange ? { from: saved.dateRange.from, to: saved.dateRange.to } : week,
});

/** The Insights filters as a saved filter keeps them. */
export const toConfiguration = (
  filters: InsightsFilterValues,
): InsightsFilterConfigurationInput => ({
  operationHashes: [...filters.operations],
  clientFilters: filters.clients.map(name => ({ name })),
  schemaCoordinates: filters.field.trim() ? [filters.field.trim()] : [],
  dateRange: filters.range,
});

const inWords = (saved: Configuration) => {
  const words = insightsPageWords.filterParts;
  const parts = [
    saved.clientFilters.length > 0
      ? (saved.excludeClientFilters ? words.clientsExcept : words.clients)(
          saved.clientFilters.length,
        )
      : undefined,
    saved.operationHashes.length > 0
      ? (saved.excludeOperations ? words.operationsExcept : words.operations)(
          saved.operationHashes.length,
        )
      : undefined,
    ...saved.schemaCoordinates,
  ].filter(part => part !== undefined);
  return [
    ...(parts.length > 0 ? parts : [words.everything]),
    rangeLabel(saved.dateRange ?? week).toLowerCase(),
  ].join(' · ');
};

export const savedFiltersOf = (target: Target | null | undefined): SavedFilterNode[] =>
  (target?.savedFilters.edges ?? []).map(edge => edge.node);

/** The saved filters as the Saved filters table lists them. */
export const toSavedFilterRows = (target: Target | null | undefined): SavedFilterRow[] =>
  savedFiltersOf(target).map(saved => ({
    id: saved.id,
    name: saved.name,
    filters: inWords(saved.filters),
    visibility: saved.visibility === 'SHARED' ? 'shared' : 'private',
    usedBy:
      saved.usedByAlertRulesCount > 0
        ? insightsPageWords.usedBy(saved.usedByAlertRulesCount)
        : undefined,
    views: saved.viewsCount,
    created: longDateOf(saved.createdAt),
    modified: longDateOf(saved.updatedAt),
  }));

const counts = (target: Target | null | undefined) => {
  const saved = savedFiltersOf(target);
  const shared = saved.filter(filter => filter.visibility === 'SHARED');
  return {
    count: saved.length,
    shared: shared.length,
    views: saved.reduce((sum, filter) => sum + filter.viewsCount, 0),
    top: Math.max(0, ...saved.map(filter => filter.viewsCount)),
    alerts: saved.filter(filter => filter.usedByAlertRulesCount > 0).length,
    sharedAlerts: shared.filter(filter => filter.usedByAlertRulesCount > 0).length,
  };
};

/** The page's lede, counted from the filters. */
export function toSavedFiltersLede(target: Target | null | undefined) {
  const { count, shared, sharedAlerts } = counts(target);
  return insightsPageWords.savedLede(count, shared, sharedAlerts);
}

/** The page's four numbers. */
export function toSavedFilterStats(target: Target | null | undefined): StatGroupEntry[] {
  const { count, shared, views, top, alerts } = counts(target);
  return insightsPageWords.savedStats(count, shared, views, top, alerts);
}
