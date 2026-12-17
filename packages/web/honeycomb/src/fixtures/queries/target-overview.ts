import { graphql } from '../__generated__';
import type { TargetOverviewQuery, TargetPreviousWeekQuery } from '../__generated__/graphql';
import type { StatGroupEntry } from '../../components/blocks/stat-group/stat-group';
import type { VersionEntry } from '../../components/blocks/version-list/version-list';
import { addressOf } from '../address';
import { formatCompact } from '../charts';
import { dayLabel, timeOf } from './format';

/** One target's latest versions, a week of usage and what nobody queried in a month. */
export const TargetOverviewDocument = graphql(`
  query TargetOverview(
    $target: TargetReferenceInput!
    $week: DateRangeInput!
    $month: DateRangeInput!
  ) {
    target(reference: $target) {
      id
      slug
      hasSchema
      cdnUrl
      project {
        id
        slug
        type
      }
      contracts {
        edges {
          node {
            id
            contractName
          }
        }
      }
      schemaVersions(first: 3) {
        edges {
          node {
            id
            date
            meta {
              author
              commit
            }
            log {
              __typename
              ... on PushedSchemaLog {
                id
                service
              }
              ... on DeletedSchemaLog {
                id
                deletedService
              }
            }
            schemaChanges {
              edges {
                node {
                  severityLevel
                  message(withSafeBasedOnUsageNote: false)
                }
              }
            }
          }
        }
      }
      latestValidSchemaVersion {
        id
        date
        unusedSchema(period: { absoluteRange: $month }) {
          types {
            __typename
            name
            ... on GraphQLObjectType {
              fields {
                name
              }
            }
            ... on GraphQLInterfaceType {
              fields {
                name
              }
            }
          }
        }
      }
      schemaVersionsCount(period: $week)
      operationsStats(period: $week) {
        totalRequests
        totalFailures
        duration {
          p95
        }
        requestsOverTime(resolution: 9) {
          date
          value
        }
        failuresOverTime(resolution: 9) {
          date
          value
        }
        durationOverTime(resolution: 9) {
          date
          duration {
            p95
          }
        }
        clients {
          edges {
            node {
              name
              count
            }
          }
        }
      }
    }
  }
`);

/** The week before, asked apart because a plan's retention may refuse it. */
export const TargetPreviousWeekDocument = graphql(`
  query TargetPreviousWeek($target: TargetReferenceInput!, $before: DateRangeInput!) {
    target(reference: $target) {
      id
      operationsStats(period: $before) {
        totalRequests
        totalFailures
        duration {
          p95
        }
        clients {
          edges {
            node {
              name
            }
          }
        }
      }
    }
  }
`);

export type TargetOverviewData = NonNullable<TargetOverviewQuery['target']>;
type Version = TargetOverviewData['schemaVersions']['edges'][number]['node'];

const plural = (count: number, one: string) => `${count} ${one}${count === 1 ? '' : 's'}`;
const hashOf = (version: { id: string; meta?: { commit?: string | null } | null }) =>
  (version.meta?.commit ?? version.id).slice(0, 7);
const when = (date: string, now: Date) =>
  dayLabel(date, now) === 'Today'
    ? `Today ${timeOf(date)}`
    : `${dayLabel(date, now)} ${timeOf(date)}`;

const verdicts = {
  BREAKING: { tone: 'danger', label: 'Breaking' },
  DANGEROUS: { tone: 'warning', label: 'Dangerous' },
  SAFE: { tone: 'success', label: 'Safe' },
} as const;

function verdictOf(version: Version): VersionEntry['status'] {
  const levels = (version.schemaChanges?.edges ?? []).map(edge => edge.node.severityLevel);
  return levels.length === 0
    ? undefined
    : verdicts[
        levels.includes('BREAKING')
          ? 'BREAKING'
          : levels.includes('DANGEROUS')
            ? 'DANGEROUS'
            : 'SAFE'
      ];
}

function summaryOf(version: Version): string {
  const changes = (version.schemaChanges?.edges ?? []).map(edge => edge.node.message);
  if (version.log.__typename === 'DeletedSchemaLog') {
    return `Removed the ${version.log.deletedService} subgraph`;
  }
  return changes.length === 0
    ? 'No schema changes'
    : changes.length === 1
      ? changes[0]!
      : `${changes[0]}, and ${plural(changes.length - 1, 'more change')}`;
}

/** The latest versions as the Schema history block lists them, newest first. */
export const toVersionRows = (
  target: TargetOverviewData | null | undefined,
  organization: string,
  now: Date,
): VersionEntry[] =>
  (target?.schemaVersions.edges ?? []).map(({ node: version }, index) => {
    const service = version.log.__typename === 'PushedSchemaLog' ? version.log.service : undefined;
    return {
      version: hashOf(version),
      summary: summaryOf(version),
      meta: [
        when(version.date, now),
        service ? `${service} subgraph` : undefined,
        version.meta?.author?.split(' ')[0],
      ]
        .filter(Boolean)
        .join(' · '),
      status: verdictOf(version),
      live: index === 0 ? 'Live' : undefined,
      href: addressOf({
        organization,
        project: target?.project.slug,
        target: target?.slug,
        location: { section: 'Schema', page: 'History' },
        entity: version.id,
      }),
    };
  });

/** The fields nobody queried in the month, as coordinates. */
export const toUnusedFields = (target: TargetOverviewData | null | undefined): string[] =>
  (target?.latestValidSchemaVersion?.unusedSchema?.types ?? []).flatMap(type =>
    'fields' in type ? type.fields.map(field => `${type.name}.${field.name}`) : [],
  );

const percent = (share: number, digits: number) => `${(share * 100).toFixed(digits)}%`;
const errorRate = (stats: { totalRequests: number; totalFailures: number }) =>
  stats.totalRequests > 0 ? stats.totalFailures / stats.totalRequests : 0;

/** The week's four numbers, each against the week before when the plan keeps it. */
export function toTargetWeek(
  target: TargetOverviewData | null | undefined,
  before: TargetPreviousWeekQuery | undefined,
): StatGroupEntry[] {
  const week = target?.operationsStats;
  if (!week) {
    return [];
  }
  const earlier = before?.target?.operationsStats;
  const previous = earlier && earlier.totalRequests > 0 ? earlier : undefined;
  const moved = previous && week.totalRequests / previous.totalRequests - 1;
  const points = previous && (errorRate(week) - errorRate(previous)) * 100;
  const slower = previous && week.duration.p95 - previous.duration.p95;
  const names = new Set(previous?.clients.edges.map(edge => edge.node.name));
  const fresh = week.clients.edges.filter(edge => !names.has(edge.node.name)).length;
  const requests = week.requestsOverTime.map(point => point.value);
  return [
    {
      label: 'Requests',
      value: formatCompact(week.totalRequests),
      change:
        moved === undefined ? undefined : `${moved < 0 ? '↓' : '↑'} ${percent(Math.abs(moved), 1)}`,
      tone: moved === undefined ? undefined : moved < 0 ? 'danger' : 'success',
      trend: requests,
    },
    {
      label: 'Error rate',
      value: percent(errorRate(week), 2),
      change:
        points === undefined
          ? undefined
          : `${points > 0 ? '↑' : '↓'} ${Math.abs(points).toFixed(2)} pts`,
      tone: points === undefined ? undefined : points > 0 ? 'danger' : 'success',
      trend: week.failuresOverTime.map((point, index) =>
        requests[index] ? point.value / requests[index]! : 0,
      ),
    },
    {
      label: 'p95 latency',
      value: `${Math.round(week.duration.p95)}ms`,
      change:
        slower === undefined
          ? undefined
          : `${slower > 0 ? '↑' : '↓'} ${Math.abs(Math.round(slower))}ms`,
      tone: slower === undefined ? undefined : slower > 0 ? 'danger' : 'success',
      trend: week.durationOverTime.map(point => point.duration.p95),
    },
    {
      label: 'Clients',
      value: String(week.clients.edges.length),
      change: previous ? (fresh > 0 ? `${fresh} new` : 'none new') : undefined,
      trend: requests,
    },
  ];
}

/** The week in the words the page's head is made from. */
export function toTargetWeekWords(target: TargetOverviewData | null | undefined, now: Date) {
  const latest = target?.schemaVersions.edges[0]?.node;
  const week = target?.operationsStats;
  return {
    version: latest ? hashOf(latest) : undefined,
    since: latest ? when(latest.date, now).replace(/^Today /, '') : undefined,
    publishes: target?.schemaVersionsCount ?? 0,
    clients: week?.clients.edges.length ?? 0,
    requests: formatCompact(week?.totalRequests ?? 0),
    errorRate: percent(week ? errorRate(week) : 0, 2),
    unused: toUnusedFields(target).length,
  };
}
