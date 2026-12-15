import { useMemo, useRef } from 'react';
import { useQuery } from 'urql';
import { LayoutContent } from '@/components/layouts/layout-content';
import { DataTable } from '@/components/ui/data-table/data-table';
import { DataTableCell } from '@/components/ui/data-table/data-table-cell';
import { EmptyList } from '@/components/ui/empty-list';
import { Meta } from '@/components/ui/meta';
import { SubPageLayoutHeader } from '@/components/ui/page-content-layout';
import { QueryError } from '@/components/ui/query-error';
import { graphql } from '@/gql';
import { useSlugs } from '@/lib/hooks';
import { useResetState } from '@/lib/hooks/use-reset-state';
import { Link } from '@tanstack/react-router';
import type { ColumnDef } from '@tanstack/react-table';

export const AffectedDeploymentsQuery = graphql(`
  query AffectedDeploymentsQuery(
    $organizationSlug: String!
    $projectSlug: String!
    $targetSlug: String!
    $schemaCheckId: ID!
    $first: Int
    $after: String
  ) {
    target(
      reference: {
        bySelector: {
          organizationSlug: $organizationSlug
          projectSlug: $projectSlug
          targetSlug: $targetSlug
        }
      }
    ) {
      id
      schemaCheck(id: $schemaCheckId) {
        __typename
        id
        ... on FailedSchemaCheck {
          breakingSchemaChanges {
            edges {
              node {
                path
                appDeploymentCoordinates
                message(withSafeBasedOnUsageNote: false)
                affectedAppDeployments(first: $first, after: $after) {
                  edges {
                    cursor
                    node {
                      id
                      name
                      version
                      totalAffectedOperations
                      activatedAt
                      retiredAt
                      lastUsed
                    }
                  }
                  totalCount
                  pageInfo {
                    hasNextPage
                    endCursor
                  }
                }
              }
            }
          }
        }
        ... on SuccessfulSchemaCheck {
          breakingSchemaChanges {
            edges {
              node {
                path
                appDeploymentCoordinates
                message(withSafeBasedOnUsageNote: false)
                affectedAppDeployments(first: $first, after: $after) {
                  edges {
                    cursor
                    node {
                      id
                      name
                      version
                      totalAffectedOperations
                      activatedAt
                      retiredAt
                      lastUsed
                    }
                  }
                  totalCount
                  pageInfo {
                    hasNextPage
                    endCursor
                  }
                }
              }
            }
          }
        }
      }
    }
  }
`);

type AffectedDeployment = {
  id: string;
  name: string;
  version: string;
  totalOperations: number;
  activatedAt: string | null;
  retiredAt: string | null;
  lastUsed: string | null;
};

const PAGE_SIZE = 20;

export function affectedDeploymentsVariables(
  slugs: { organizationSlug: string; projectSlug: string; targetSlug: string },
  schemaCheckId: string,
  after: string | null,
) {
  return { ...slugs, schemaCheckId, first: PAGE_SIZE, after };
}

const EMPTY_PAGE = {
  deployments: [] as AffectedDeployment[],
  hasNextPage: false,
  endCursor: null as string | null | undefined,
  totalCount: 0,
  appDeploymentCoordinates: null as ReadonlyArray<string> | null,
};

function TargetChecksAffectedDeploymentsContent(props: {
  schemaCheckId: string;
  coordinate?: string;
}) {
  const { organizationSlug, projectSlug, targetSlug } = useSlugs('target');
  const [endCursors, setEndCursors] = useResetState<string[]>(
    [],
    [props.schemaCheckId, props.coordinate],
  );

  const [data] = useQuery({
    query: AffectedDeploymentsQuery,
    variables: affectedDeploymentsVariables(
      { organizationSlug, projectSlug, targetSlug },
      props.schemaCheckId,
      endCursors[endCursors.length - 1] ?? null,
    ),
  });

  const page = useMemo(() => {
    const schemaCheck = data.data?.target?.schemaCheck;
    if (!schemaCheck) {
      return EMPTY_PAGE;
    }

    const breakingChanges =
      'breakingSchemaChanges' in schemaCheck ? schemaCheck.breakingSchemaChanges : null;

    if (!breakingChanges?.edges) {
      return EMPTY_PAGE;
    }

    for (const edge of breakingChanges.edges) {
      const change = edge.node;
      const coordinate = change.path?.join('.') ?? 'unknown';

      if (coordinate === props.coordinate && change.affectedAppDeployments) {
        return {
          deployments:
            change.affectedAppDeployments.edges?.map(
              (edge): AffectedDeployment => ({
                id: edge.node.id,
                name: edge.node.name,
                version: edge.node.version,
                totalOperations: edge.node.totalAffectedOperations,
                activatedAt: edge.node.activatedAt ?? null,
                retiredAt: edge.node.retiredAt ?? null,
                lastUsed: edge.node.lastUsed ?? null,
              }),
            ) ?? [],
          hasNextPage: change.affectedAppDeployments.pageInfo.hasNextPage,
          endCursor: change.affectedAppDeployments.pageInfo.endCursor,
          totalCount: change.affectedAppDeployments.totalCount,
          appDeploymentCoordinates: change.appDeploymentCoordinates ?? null,
        };
      }
    }

    return EMPTY_PAGE;
  }, [data.data?.target?.schemaCheck, props.coordinate]);

  // A page in flight first arrives partial from the cache, with the connection null, so keep
  // showing the last settled page until the network result lands.
  const loading = data.fetching || data.stale;
  const settledPage = useRef(EMPTY_PAGE);
  if (!loading) {
    settledPage.current = page;
  }
  const { deployments, hasNextPage, endCursor, totalCount, appDeploymentCoordinates } = loading
    ? settledPage.current
    : page;

  if (data.error) {
    return (
      <QueryError organizationSlug={organizationSlug} error={data.error} showLogoutButton={false} />
    );
  }

  const appVersionLink = (deployment: AffectedDeployment) => ({
    to: '/$organizationSlug/$projectSlug/$targetSlug/apps/$appName/$appVersion' as const,
    params: {
      organizationSlug,
      projectSlug,
      targetSlug,
      appName: deployment.name,
      appVersion: deployment.version,
    },
    // The deployments were looked up by these coordinates, which can differ from the path.
    search: { coordinates: appDeploymentCoordinates?.join(',') ?? props.coordinate },
  });

  const columns: ColumnDef<AffectedDeployment, unknown>[] = [
    {
      id: 'name',
      header: 'App Name',
      meta: { width: 'md' },
      cell: ({ row }) => (
        <DataTableCell kind="link" label={row.original.name} link={appVersionLink(row.original)} />
      ),
    },
    {
      id: 'version',
      header: 'Version',
      meta: { width: 'fill' },
      cell: ({ row }) => <DataTableCell kind="text" value={row.original.version} />,
    },
    {
      id: 'activatedAt',
      header: 'Activated',
      cell: ({ row }) =>
        row.original.activatedAt ? (
          <DataTableCell kind="time" date={row.original.activatedAt} mode="relative-info" />
        ) : (
          <DataTableCell kind="placeholder" />
        ),
    },
    {
      id: 'lastUsed',
      header: 'Last Used',
      cell: ({ row }) =>
        row.original.lastUsed ? (
          <DataTableCell kind="time" date={row.original.lastUsed} mode="relative-info" />
        ) : (
          <DataTableCell kind="placeholder" />
        ),
    },
    {
      id: 'totalOperations',
      header: 'Total Operations',
      meta: { align: 'right' },
      cell: ({ row }) => (
        <DataTableCell
          kind="link"
          tone="accent"
          label={`${row.original.totalOperations} ${
            row.original.totalOperations === 1 ? 'operation' : 'operations'
          }`}
          link={appVersionLink(row.original)}
        />
      ),
    },
  ];

  return (
    <>
      <Meta title="Affected App Deployments" />
      <div className="flex h-full flex-1 flex-col py-6">
        <SubPageLayoutHeader
          subPageTitle={
            <span className="flex items-center">
              <Link
                to="/$organizationSlug/$projectSlug/$targetSlug/checks/$schemaCheckId"
                params={{
                  organizationSlug,
                  projectSlug,
                  targetSlug,
                  schemaCheckId: props.schemaCheckId,
                }}
                className="text-warning hover:underline"
              >
                Schema Check
              </Link>
              <span className="mx-2 text-fg-secondary">/</span>
              <span>Affected App Deployments</span>
            </span>
          }
          description={
            props.coordinate ? (
              <>
                App deployments affected by breaking change to{' '}
                <code className="rounded-sm bg-surface-code px-1 py-0.5 font-mono text-warning">
                  {props.coordinate}
                </code>
              </>
            ) : (
              'All app deployments affected by breaking changes in this schema check'
            )
          }
        />
        <div className="mt-4" />
        {!loading && deployments.length === 0 ? (
          <EmptyList
            title="No affected app deployments"
            description={
              props.coordinate
                ? `No active app deployments are affected by the breaking change to ${props.coordinate}`
                : 'No active app deployments are affected by the breaking changes in this schema check'
            }
          />
        ) : (
          <DataTable
            loading={loading && deployments.length === 0}
            data={deployments}
            columns={columns}
            getRowId={deployment => deployment.id}
            pagination={{
              kind: 'cursor',
              hasPreviousPage: endCursors.length > 0,
              hasNextPage,
              onPrevious: () => setEndCursors(cursors => cursors.slice(0, -1)),
              onNext: () => {
                const next = endCursor;
                if (next) {
                  setEndCursors(cursors => [...cursors, next]);
                }
              },
              summary: `Page ${endCursors.length + 1} of ${Math.max(
                1,
                Math.ceil(totalCount / PAGE_SIZE),
              )} · ${totalCount} affected deployments`,
              loading,
            }}
          />
        )}
      </div>
    </>
  );
}

export function TargetChecksAffectedDeploymentsPage(props: {
  schemaCheckId: string;
  coordinate?: string;
}) {
  return (
    <LayoutContent className="min-h-(--min-h-content)">
      <TargetChecksAffectedDeploymentsContent {...props} />
    </LayoutContent>
  );
}
