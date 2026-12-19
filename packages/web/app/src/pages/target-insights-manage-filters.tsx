import { ReactElement, useCallback, useEffect, useMemo, useState } from 'react';
import { formatISO } from 'date-fns';
import { BellRing, Lock, Users } from 'lucide-react';
import { useMutation, useQuery } from 'urql';
import { LayoutContent } from '@/components/layouts/layout-content';
import { BackLink } from '@/components/navigation/back-link';
import { RetentionNote } from '@/components/organization/billing/retention-note';
import {
  fromApiOperationTypes,
  savedFilterToSearchParams,
  toApiOperationTypes,
  type InsightsOperationType,
} from '@/components/target/insights/search-params';
import {
  explorerTypesToFieldCoordinates,
  InsightsSchemaFilterOptions_Query,
  nameSelections,
  OPERATION_TYPE_ITEMS,
  SCHEMA_UNAVAILABLE_NOTE,
  schemaFilterItems,
} from '@/components/target/insights/use-insights-filter-dimensions';
import { DataTable } from '@/components/ui/data-table/data-table';
import { DataTableCell } from '@/components/ui/data-table/data-table-cell';
import { DateRangePicker } from '@/components/ui/date-range-picker';
import { EmptyList } from '@/components/ui/empty-list';
import { FilterDropdown } from '@/components/ui/filters/filter-dropdown/filter-dropdown';
import type { FilterItem, FilterSelection } from '@/components/ui/filters/filter-dropdown/types';
import { decodeIdSelections } from '@/components/ui/filters/filter-menu/url-filter';
import { Meta } from '@/components/ui/meta';
import { PageLead } from '@/components/ui/page-lead';
import { Button } from '@/components/ui/primitives/button/button';
import { Input } from '@/components/ui/primitives/input/input';
import { Skeleton } from '@/components/ui/primitives/skeleton/skeleton';
import { Spinner } from '@/components/ui/primitives/spinner/spinner';
import { useToast } from '@/components/ui/primitives/toast/toast';
import { QueryError } from '@/components/ui/query-error';
import { StatCard } from '@/components/ui/stat-card/stat-card';
import { graphql } from '@/gql';
import { SavedFilterVisibilityType } from '@/gql/graphql';
import { parse } from '@/lib/date-math';
import { useSlugs } from '@/lib/hooks';
import { retentionBoundary } from '@/lib/hooks/use-date-range-controller';
import { useRangeWithin } from '@/lib/hooks/use-range-within';
import type { ResultOf } from '@graphql-typed-document-node/core';
import { Link } from '@tanstack/react-router';
import { createColumnHelper, type ColumnDef } from '@tanstack/react-table';

export const ManageFilters_SavedFiltersQuery = graphql(`
  query ManageFilters_SavedFiltersQuery(
    $selector: TargetSelectorInput!
    $organizationSlug: String!
  ) {
    organization: organizationBySlug(organizationSlug: $organizationSlug) {
      id
      usageRetentionInDays
    }
    target(reference: { bySelector: $selector }) {
      id
      savedFilters(first: 50) {
        edges {
          cursor
          node {
            id
            name
            description
            visibility
            viewsCount
            createdAt
            updatedAt
            filters {
              operationHashes
              clientFilters {
                name
                versions
              }
              dateRange {
                from
                to
              }
              excludeOperations
              excludeClientFilters
              schemaCoordinates
              operationTypes
            }
            createdBy {
              id
              displayName
            }
            viewerCanUpdate
            viewerCanDelete
            usedByAlertRulesCount
          }
        }
        pageInfo {
          hasNextPage
          endCursor
        }
      }
      viewerCanCreateSavedFilter
      viewerCanShareSavedFilter
    }
  }
`);

export const ManageFilters_DeleteSavedFilterMutation = graphql(`
  mutation ManageFilters_DeleteSavedFilter($input: DeleteSavedFilterInput!) {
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

const ManageFilters_UpdateSavedFilterMutation = graphql(`
  mutation ManageFilters_UpdateSavedFilter($input: UpdateSavedFilterInput!) {
    updateSavedFilter(input: $input) {
      error {
        message
      }
      ok {
        savedFilter {
          id
          name
          filters {
            operationHashes
            clientFilters {
              name
              versions
            }
            dateRange {
              from
              to
            }
            excludeOperations
            excludeClientFilters
            schemaCoordinates
            operationTypes
          }
        }
      }
    }
  }
`);

const ManageFilters_OperationStatsQuery = graphql(`
  query ManageFilters_OperationStats($selector: TargetSelectorInput!, $period: DateRangeInput!) {
    target(reference: { bySelector: $selector }) {
      id
      operationsStats(period: $period) {
        operations {
          edges {
            node {
              id
              name
              operationHash
            }
          }
        }
        clients {
          edges {
            node {
              name
              versions {
                version
              }
            }
          }
        }
      }
    }
  }
`);

const DEFAULT_DATE_RANGE = { from: 'now-7d', to: 'now' };

type SavedFilterNode = NonNullable<
  ResultOf<typeof ManageFilters_SavedFiltersQuery>['target']
>['savedFilters']['edges'][number]['node'];

function NameCell({
  filter,
  isRenaming,
  onStopRename,
}: {
  filter: SavedFilterNode;
  isRenaming: boolean;
  onStopRename: () => void;
}) {
  const { organizationSlug, projectSlug, targetSlug } = useSlugs('target');
  const [updateResult, updateSavedFilter] = useMutation(ManageFilters_UpdateSavedFilterMutation);
  const { toast } = useToast();
  const [renameValue, setRenameValue] = useState(filter.name);

  useEffect(() => {
    if (isRenaming) setRenameValue(filter.name);
  }, [isRenaming, filter.name]);

  const handleRename = useCallback(async () => {
    const trimmed = renameValue.trim();
    if (!trimmed || trimmed === filter.name) {
      onStopRename();
      return;
    }
    const result = await updateSavedFilter({
      input: {
        id: filter.id,
        target: { bySelector: { organizationSlug, projectSlug, targetSlug } },
        name: trimmed,
      },
    });
    if (result.error || result.data?.updateSavedFilter.error) {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: result.error?.message || result.data?.updateSavedFilter.error?.message,
      });
    } else {
      toast({ title: 'Filter renamed', description: 'The saved filter has been renamed.' });
      onStopRename();
    }
  }, [
    renameValue,
    filter.name,
    filter.id,
    organizationSlug,
    projectSlug,
    targetSlug,
    updateSavedFilter,
    toast,
    onStopRename,
  ]);

  if (!isRenaming) return <DataTableCell kind="text" value={filter.name} weight="medium" />;

  return (
    <span className="flex items-center gap-2" onClick={e => e.stopPropagation()}>
      <Input
        value={renameValue}
        onChange={e => setRenameValue(e.target.value)}
        onKeyDown={e => {
          if (e.key === 'Enter') void handleRename();
          else if (e.key === 'Escape') onStopRename();
        }}
        size="compact"
      />
      <Button
        variant="primary"
        onClick={() => void handleRename()}
        disabled={
          updateResult.fetching || !renameValue.trim() || renameValue.trim() === filter.name
        }
      >
        Save
      </Button>
    </span>
  );
}

function VisibilityCell({ filter }: { filter: SavedFilterNode }) {
  const shared = filter.visibility === SavedFilterVisibilityType.Shared;
  return (
    <span className="inline-flex items-center gap-3">
      <DataTableCell
        kind="status"
        label={shared ? 'Shared' : 'Private'}
        icon={shared ? Users : Lock}
      />
      {filter.usedByAlertRulesCount > 0 && (
        <DataTableCell
          kind="status"
          label="In use"
          icon={BellRing}
          tooltip={`Used by ${filter.usedByAlertRulesCount} alert rule${
            filter.usedByAlertRulesCount === 1 ? '' : 's'
          }. Detach it from those alerts to delete.`}
        />
      )}
    </span>
  );
}

function ActionsCell({
  filter,
  onRename,
  onDelete,
}: {
  filter: SavedFilterNode;
  onRename: () => void;
  onDelete: () => void;
}) {
  const { organizationSlug, projectSlug, targetSlug } = useSlugs('target');
  return (
    <DataTableCell
      kind="actions"
      label={`Actions for ${filter.name}`}
      sections={[
        [
          {
            label: 'View in Insights',
            render: (
              <Link
                to="/$organizationSlug/$projectSlug/$targetSlug/insights"
                params={{ organizationSlug, projectSlug, targetSlug }}
                search={savedFilterToSearchParams(filter)}
              />
            ),
          },
          filter.visibility === SavedFilterVisibilityType.Shared && {
            label: 'Create alert',
            render: (
              <Link
                to="/$organizationSlug/$projectSlug/$targetSlug/alerts/create"
                params={{ organizationSlug, projectSlug, targetSlug }}
                search={{ savedFilterId: filter.id }}
              />
            ),
          },
          filter.viewerCanUpdate && { label: 'Rename', onClick: onRename },
          filter.viewerCanDelete &&
            (filter.usedByAlertRulesCount > 0
              ? { label: 'Delete', variant: 'destructiveAction', disabled: true }
              : { label: 'Delete', variant: 'destructiveAction', onClick: onDelete }),
        ],
      ]}
    />
  );
}

function SavedFilterRowFilters({
  filter,
  dataRetentionInDays,
}: {
  filter: SavedFilterNode;
  dataRetentionInDays: number;
}) {
  const { organizationSlug, projectSlug, targetSlug } = useSlugs('target');
  const { operationHashes, clientFilters, schemaCoordinates, operationTypes } = filter.filters;

  const startDate = useMemo(() => retentionBoundary(dataRetentionInDays), [dataRetentionInDays]);
  // A range saved before a downgrade, or before retention was enforced, shows the default instead.
  const savedDateRange = filter.filters.dateRange ?? DEFAULT_DATE_RANGE;
  const [dateRange, setDateRange] = useRangeWithin(savedDateRange, startDate, DEFAULT_DATE_RANGE);

  const resolvedPeriod = useMemo(() => {
    const from = parse(dateRange.from);
    const to = parse(dateRange.to);
    if (from && to) {
      return { from: formatISO(from), to: formatISO(to) };
    }
    const fallbackFrom = parse('now-7d')!;
    const fallbackTo = parse('now')!;
    return { from: formatISO(fallbackFrom), to: formatISO(fallbackTo) };
  }, [dateRange]);

  const [opsQuery] = useQuery({
    query: ManageFilters_OperationStatsQuery,
    variables: {
      selector: { organizationSlug, projectSlug, targetSlug },
      period: resolvedPeriod,
    },
  });

  const { allOperationItems, hashToNameMap } = useMemo(() => {
    const map = new Map<string, string>();
    const statsOps = opsQuery.data?.target?.operationsStats?.operations?.edges ?? [];

    for (const edge of statsOps) {
      if (edge.node.operationHash) {
        map.set(edge.node.operationHash, edge.node.name);
      }
    }

    const items: FilterItem[] = statsOps
      .filter(e => e.node.operationHash != null)
      .map(e => ({
        id: e.node.operationHash!,
        name: e.node.name,
        values: [],
      }));

    for (const hash of operationHashes) {
      if (!map.has(hash)) {
        items.push({ id: hash, name: hash, values: [], unavailable: true });
      }
    }

    return { allOperationItems: items, hashToNameMap: map };
  }, [opsQuery.data, operationHashes]);

  const allClientItems = useMemo<FilterItem[]>(() => {
    const statsClients = opsQuery.data?.target?.operationsStats?.clients?.edges ?? [];
    const clientNameSet = new Set(statsClients.map(e => e.node.name));

    const items: FilterItem[] = statsClients.map(e => ({
      name: e.node.name,
      values: e.node.versions.map(v => v.version),
    }));

    for (const cf of clientFilters) {
      if (!clientNameSet.has(cf.name)) {
        items.push({ name: cf.name, values: cf.versions ?? [], unavailable: true });
      }
    }

    return items;
  }, [opsQuery.data, clientFilters]);

  // Same document the Insights page preloads, so this is usually a cache hit shared by every row.
  const [schemaOptionsQuery] = useQuery({
    query: InsightsSchemaFilterOptions_Query,
    variables: { selector: { organizationSlug, projectSlug, targetSlug } },
    requestPolicy: 'cache-first',
  });
  const explorer = schemaOptionsQuery.data?.target?.latestValidSchemaVersion?.explorer;
  // A partial cache answer (stale) is not an answer: the field list would strike everything through.
  const schemaOptionsReady =
    !schemaOptionsQuery.fetching && !schemaOptionsQuery.stale && !schemaOptionsQuery.error;
  const fieldItems = useMemo<FilterItem[]>(
    () =>
      schemaFilterItems(
        explorerTypesToFieldCoordinates(explorer?.types ?? []),
        schemaCoordinates,
        schemaOptionsReady,
      ),
    [explorer?.types, schemaCoordinates, schemaOptionsReady],
  );
  const operationItems = opsQuery.fetching
    ? operationHashes.map(hash => ({ id: hash, name: hash, values: [] as string[] }))
    : allOperationItems;
  const clientItems = opsQuery.fetching
    ? clientFilters.map(c => ({ name: c.name, values: c.versions ?? [] }))
    : allClientItems;

  const savedOperationSelections = useMemo<FilterSelection[]>(
    () =>
      operationHashes.map(hash => ({
        id: hash,
        name: hashToNameMap.get(hash) ?? hash,
        values: null,
      })),
    [operationHashes, hashToNameMap],
  );
  const savedClientSelections = useMemo<FilterSelection[]>(
    () =>
      clientFilters.map(c => ({
        name: c.name,
        values: c.versions?.length ? [...c.versions] : null,
      })),
    [clientFilters],
  );

  const savedFieldSelections = useMemo(
    () => nameSelections(schemaCoordinates),
    [schemaCoordinates],
  );

  const savedOperationTypeSelections = useMemo(
    () => decodeIdSelections(fromApiOperationTypes(operationTypes), OPERATION_TYPE_ITEMS),
    [operationTypes],
  );

  const [operationSelections, setOperationSelections] =
    useState<FilterSelection[]>(savedOperationSelections);
  const [clientSelections, setClientSelections] =
    useState<FilterSelection[]>(savedClientSelections);
  const [fieldSelections, setFieldSelections] = useState<FilterSelection[]>(savedFieldSelections);
  const [showOperationFilter, setShowOperationFilter] = useState(operationHashes.length > 0);
  const [showClientFilter, setShowClientFilter] = useState(clientFilters.length > 0);
  const [showFieldFilter, setShowFieldFilter] = useState(schemaCoordinates.length > 0);
  const [operationTypeSelections, setOperationTypeSelections] = useState<FilterSelection[]>(
    savedOperationTypeSelections,
  );
  const [showOperationTypeFilter, setShowOperationTypeFilter] = useState(operationTypes.length > 0);
  const [excludeOperations, setExcludeOperations] = useState(
    filter.filters.excludeOperations ?? false,
  );
  const [excludeClientFilters, setExcludeClientFilters] = useState(
    filter.filters.excludeClientFilters ?? false,
  );

  const filterDataKey = JSON.stringify(filter.filters);
  useEffect(() => {
    setOperationSelections(savedOperationSelections);
    setClientSelections(savedClientSelections);
    setFieldSelections(savedFieldSelections);
    setShowOperationFilter(operationHashes.length > 0);
    setShowClientFilter(clientFilters.length > 0);
    setShowFieldFilter(schemaCoordinates.length > 0);
    setOperationTypeSelections(savedOperationTypeSelections);
    setShowOperationTypeFilter(operationTypes.length > 0);
    setDateRange(savedDateRange);
    setExcludeOperations(filter.filters.excludeOperations ?? false);
    setExcludeClientFilters(filter.filters.excludeClientFilters ?? false);
  }, [filterDataKey]);

  const hasChanges = useMemo(() => {
    if (showOperationFilter !== operationHashes.length > 0) return true;
    if (showClientFilter !== clientFilters.length > 0) return true;
    if (showFieldFilter !== schemaCoordinates.length > 0) return true;
    if (showOperationTypeFilter !== operationTypes.length > 0) return true;
    if (dateRange.from !== savedDateRange.from || dateRange.to !== savedDateRange.to) return true;

    const normalizeOps = (sels: FilterSelection[]) =>
      sels
        .map(s => s.id ?? s.name)
        .sort()
        .join('\0');
    if (normalizeOps(operationSelections) !== normalizeOps(savedOperationSelections)) return true;
    if (normalizeOps(fieldSelections) !== normalizeOps(savedFieldSelections)) return true;
    if (normalizeOps(operationTypeSelections) !== normalizeOps(savedOperationTypeSelections))
      return true;

    const normalizeClients = (sels: FilterSelection[]) =>
      JSON.stringify(
        sels
          .map(s => ({ name: s.name, values: s.values }))
          .sort((a, b) => a.name.localeCompare(b.name)),
      );
    if (normalizeClients(clientSelections) !== normalizeClients(savedClientSelections)) return true;

    if (excludeOperations !== (filter.filters.excludeOperations ?? false)) return true;
    if (excludeClientFilters !== (filter.filters.excludeClientFilters ?? false)) return true;

    return false;
  }, [
    operationSelections,
    clientSelections,
    fieldSelections,
    operationTypeSelections,
    showOperationFilter,
    showClientFilter,
    showFieldFilter,
    showOperationTypeFilter,
    dateRange,
    savedOperationSelections,
    savedClientSelections,
    savedFieldSelections,
    savedOperationTypeSelections,
    operationHashes,
    clientFilters,
    schemaCoordinates,
    operationTypes,
    savedDateRange,
    excludeOperations,
    excludeClientFilters,
    filter.filters.excludeOperations,
    filter.filters.excludeClientFilters,
  ]);

  const handleCancel = useCallback(() => {
    setOperationSelections(savedOperationSelections);
    setClientSelections(savedClientSelections);
    setFieldSelections(savedFieldSelections);
    setShowOperationFilter(operationHashes.length > 0);
    setShowClientFilter(clientFilters.length > 0);
    setShowFieldFilter(schemaCoordinates.length > 0);
    setOperationTypeSelections(savedOperationTypeSelections);
    setShowOperationTypeFilter(operationTypes.length > 0);
    setDateRange(savedDateRange);
    setExcludeOperations(filter.filters.excludeOperations ?? false);
    setExcludeClientFilters(filter.filters.excludeClientFilters ?? false);
  }, [
    savedOperationSelections,
    savedClientSelections,
    savedFieldSelections,
    savedOperationTypeSelections,
    operationHashes,
    clientFilters,
    schemaCoordinates,
    operationTypes,
    savedDateRange,
    filter.filters.excludeOperations,
    filter.filters.excludeClientFilters,
  ]);

  const [updateResult, updateSavedFilter] = useMutation(ManageFilters_UpdateSavedFilterMutation);
  const { toast } = useToast();

  const handleSave = useCallback(async () => {
    const newOperationHashes = showOperationFilter
      ? operationSelections.map(s => s.id ?? s.name)
      : [];

    const newClientFilters = showClientFilter
      ? clientSelections.map(s => ({
          name: s.name,
          versions:
            s.values === null ? (clientItems.find(i => i.name === s.name)?.values ?? []) : s.values,
        }))
      : [];

    await updateSavedFilter({
      input: {
        id: filter.id,
        target: { bySelector: { organizationSlug, projectSlug, targetSlug } },
        insightsFilter: {
          operationHashes: newOperationHashes,
          clientFilters: newClientFilters,
          dateRange: { from: dateRange.from, to: dateRange.to },
          excludeOperations,
          excludeClientFilters,
          schemaCoordinates: showFieldFilter ? fieldSelections.map(s => s.name) : [],
          operationTypes: showOperationTypeFilter
            ? toApiOperationTypes(operationTypeSelections.map(s => s.id as InsightsOperationType))
            : [],
        },
      },
    }).then(result => {
      if (result.error || result.data?.updateSavedFilter.error) {
        toast({
          variant: 'destructive',
          title: 'Error',
          description: result.error?.message || result.data?.updateSavedFilter.error?.message,
        });
      } else {
        toast({
          variant: 'success',
          title: 'Filter updated',
          description: 'The saved filter has been updated.',
        });
      }
    });
  }, [
    showOperationFilter,
    showClientFilter,
    showFieldFilter,
    showOperationTypeFilter,
    operationSelections,
    clientSelections,
    fieldSelections,
    operationTypeSelections,
    clientItems,
    dateRange,
    excludeOperations,
    excludeClientFilters,
    filter.id,
    organizationSlug,
    projectSlug,
    targetSlug,
    updateSavedFilter,
    toast,
  ]);

  const loading = opsQuery.fetching || schemaOptionsQuery.fetching;
  const queryError = opsQuery.error ?? schemaOptionsQuery.error;

  return (
    <div className="px-10 py-4">
      <div className="flex flex-wrap items-center gap-2">
        <DateRangePicker
          size="compact"
          selectedRange={dateRange}
          onUpdate={({ preset }) => setDateRange(preset.range)}
          startDate={startDate}
          align="start"
          footer={<RetentionNote retentionInDays={dataRetentionInDays} subject="usage data" />}
        />
        {showOperationTypeFilter && (
          <FilterDropdown
            label="Operation type"
            items={OPERATION_TYPE_ITEMS}
            selectedItems={operationTypeSelections}
            onChange={next => {
              // Clicking the picked row again clears it; an empty pick-one chip has nothing to show.
              setOperationTypeSelections(next);
              setShowOperationTypeFilter(next.length > 0);
            }}
            onRemove={() => {
              setShowOperationTypeFilter(false);
              setOperationTypeSelections([]);
            }}
            singleSelect
          />
        )}
        {showOperationFilter && operationItems.length > 0 && (
          <FilterDropdown
            label="Operation"
            items={operationItems}
            selectedItems={operationSelections}
            onChange={setOperationSelections}
            onRemove={() => {
              setShowOperationFilter(false);
              setOperationSelections([]);
              setExcludeOperations(false);
            }}
            disabled={loading}
            excludeMode={excludeOperations}
            onExcludeModeChange={setExcludeOperations}
          />
        )}
        {showClientFilter && clientItems.length > 0 && (
          <FilterDropdown
            label="Client"
            items={clientItems}
            selectedItems={clientSelections}
            onChange={setClientSelections}
            onRemove={() => {
              setShowClientFilter(false);
              setClientSelections([]);
              setExcludeClientFilters(false);
            }}
            valuesLabel="versions"
            disabled={loading}
            excludeMode={excludeClientFilters}
            onExcludeModeChange={setExcludeClientFilters}
          />
        )}
        {showFieldFilter && (
          <FilterDropdown
            label="Field"
            items={fieldItems}
            selectedItems={fieldSelections}
            onChange={setFieldSelections}
            onRemove={() => {
              setShowFieldFilter(false);
              setFieldSelections([]);
            }}
            alwaysShowSearch
            unavailableNote={SCHEMA_UNAVAILABLE_NOTE}
          />
        )}
        {loading && <Spinner />}
        {queryError && !loading && (
          <span className="text-xs text-critical">
            {queryError.graphQLErrors[0]?.message ?? queryError.message}
          </span>
        )}
      </div>
      {filter.viewerCanUpdate && (
        <div className="mt-3 flex gap-2">
          <Button
            variant={hasChanges ? 'primary' : 'default'}
            onClick={handleSave}
            disabled={updateResult.fetching || !hasChanges}
          >
            Save changes
          </Button>
          <Button onClick={handleCancel} disabled={updateResult.fetching || !hasChanges}>
            Cancel
          </Button>
        </div>
      )}
    </div>
  );
}

const columnHelper = createColumnHelper<SavedFilterNode>();

function ManageFiltersContent() {
  const { organizationSlug, projectSlug, targetSlug } = useSlugs('target');
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [, deleteSavedFilter] = useMutation(ManageFilters_DeleteSavedFilterMutation);
  const { toast } = useToast();
  const [query] = useQuery({
    query: ManageFilters_SavedFiltersQuery,
    variables: {
      organizationSlug,
      selector: { organizationSlug, projectSlug, targetSlug },
    },
  });

  const dataRetentionInDays = query.data?.organization?.usageRetentionInDays ?? 30;
  const edges = query.data?.target?.savedFilters.edges ?? [];

  const handleDelete = useCallback(
    (filter: SavedFilterNode) => {
      void deleteSavedFilter({
        input: {
          target: { bySelector: { organizationSlug, projectSlug, targetSlug } },
          id: filter.id,
        },
      }).then(result => {
        if (result.error || result.data?.deleteSavedFilter.error) {
          toast({
            variant: 'destructive',
            title: 'Error',
            description: result.error?.message || result.data?.deleteSavedFilter.error?.message,
          });
        } else {
          toast({ title: 'Filter deleted', description: 'The saved filter has been deleted.' });
        }
      });
    },
    [deleteSavedFilter, organizationSlug, projectSlug, targetSlug, toast],
  );

  const filters: SavedFilterNode[] = useMemo(() => edges.map(e => e.node), [edges]);

  const stats = useMemo(
    () => ({
      total: filters.length,
      shared: filters.filter(f => f.visibility === SavedFilterVisibilityType.Shared).length,
      totalViews: filters.reduce((sum, f) => sum + f.viewsCount, 0),
    }),
    [filters],
  );

  const columns = useMemo<ColumnDef<SavedFilterNode, any>[]>(
    () => [
      columnHelper.accessor('name', {
        header: 'Name',
        meta: { width: 'fill' },
        cell: info => (
          <NameCell
            filter={info.row.original}
            isRenaming={renamingId === info.row.original.id}
            onStopRename={() => setRenamingId(null)}
          />
        ),
      }),
      columnHelper.accessor('viewsCount', {
        header: 'Views',
        meta: { align: 'right', width: 'xs' },
        cell: info => <DataTableCell kind="number" value={info.getValue()} />,
      }),
      columnHelper.accessor('createdAt', {
        header: 'Created',
        cell: info => <DataTableCell kind="time" date={info.getValue()} mode="absolute" />,
      }),
      columnHelper.accessor('updatedAt', {
        header: 'Modified',
        cell: info => <DataTableCell kind="time" date={info.getValue()} mode="absolute" />,
      }),
      columnHelper.display({
        id: 'visibility',
        header: 'Visibility',
        cell: ctx => <VisibilityCell filter={ctx.row.original} />,
      }),
      columnHelper.display({
        id: 'actions',
        meta: { width: 'xs' },
        cell: ctx => (
          <ActionsCell
            filter={ctx.row.original}
            onRename={() => setRenamingId(ctx.row.original.id)}
            onDelete={() => handleDelete(ctx.row.original)}
          />
        ),
      }),
    ],
    [renamingId, handleDelete, organizationSlug, projectSlug, targetSlug],
  );

  if (query.error) {
    return (
      <QueryError
        organizationSlug={organizationSlug}
        error={query.error}
        showLogoutButton={false}
      />
    );
  }

  const loading = query.fetching && !query.data;

  if (!loading && filters.length === 0) {
    return (
      <div className="py-8">
        <EmptyList
          title="No saved filters"
          description="You haven't created any saved filters yet. Create filters from the Insights page to save and share them."
        />
      </div>
    );
  }

  return (
    <>
      <div className="grid grid-cols-3 gap-4">
        <StatCard
          variants={{ tone: 'muted' }}
          title="Total Filters"
          value={loading ? <StatSkeleton /> : stats.total.toLocaleString()}
        />
        <StatCard
          variants={{ tone: 'muted' }}
          title="Shared Filters"
          value={loading ? <StatSkeleton /> : stats.shared.toLocaleString()}
        />
        <StatCard
          variants={{ tone: 'muted' }}
          title="Total Views"
          value={loading ? <StatSkeleton /> : stats.totalViews.toLocaleString()}
        />
      </div>

      <div className="mt-8">
        <DataTable
          loading={loading}
          data={filters}
          columns={columns}
          getRowId={f => f.id}
          hideRowIndicator
          renderSubComponent={row => (
            <SavedFilterRowFilters
              filter={row.original}
              dataRetentionInDays={dataRetentionInDays}
            />
          )}
        />
      </div>
    </>
  );
}

// Sized to the stat's line box, so the card keeps its height while it loads.
function StatSkeleton() {
  return (
    <span className="flex h-8 items-center">
      <Skeleton variants={{ size: 'xl', width: 'xs' }} />
    </span>
  );
}

export function TargetInsightsManageFiltersPage(): ReactElement {
  const { organizationSlug, projectSlug, targetSlug } = useSlugs('target');
  return (
    <>
      <Meta title="Manage saved filters" />
      <LayoutContent>
        <div className="pt-6 pb-3">
          <BackLink
            copy="Back to Insights"
            link={{
              params: { organizationSlug, projectSlug, targetSlug },
              search: {},
              to: '/$organizationSlug/$projectSlug/$targetSlug/insights',
            }}
          />

          <PageLead
            title="Manage saved filters"
            description="View and manage your saved filter views"
          />
        </div>
        <ManageFiltersContent />
      </LayoutContent>
    </>
  );
}
