import { graphql } from '../__generated__';
import type { TargetOverviewQuery, TargetPreviousWeekQuery } from '../__generated__/graphql';
import type { StatGroupEntry } from '../../components/blocks/stat-group/stat-group';
import type { VersionEntry } from '../../components/blocks/version-list/version-list';
import { formatCompact } from '../charts';
import { movedWords, timeWords } from '../labels';
import { targetOverviewWords as words } from '../target-overview';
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
        meta {
          commit
        }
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

type TargetOverviewData = NonNullable<TargetOverviewQuery['target']>;
type Version = TargetOverviewData['schemaVersions']['edges'][number]['node'];

const hashOf = (version: { id: string; meta?: { commit?: string | null } | null }) =>
  (version.meta?.commit ?? version.id).slice(0, 7);
const when = (date: string, now: Date) => words.when(dayLabel(date, now), timeOf(date));

function verdictOf(version: Version): VersionEntry['status'] {
  const levels = (version.schemaChanges?.edges ?? []).map(edge => edge.node.severityLevel);
  return levels.length === 0
    ? undefined
    : words.verdicts[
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
    return words.removed(version.log.deletedService);
  }
  return changes.length === 0
    ? words.noChanges
    : changes.length === 1
      ? changes[0]!
      : words.andMore(changes[0], changes.length - 1);
}

/** The latest versions as the Schema history block lists them, newest first. */
export const toVersionRows = (
  target: TargetOverviewData | null | undefined,
  now: Date,
): VersionEntry[] =>
  (target?.schemaVersions.edges ?? []).map(({ node: version }) => {
    const service = version.log.__typename === 'PushedSchemaLog' ? version.log.service : undefined;
    return {
      version: hashOf(version),
      summary: summaryOf(version),
      meta: [
        when(version.date, now),
        service ? words.subgraph(service) : undefined,
        version.meta?.author?.split(' ')[0],
      ]
        .filter(Boolean)
        .join(' · '),
      status: verdictOf(version),
      live: version.id === target?.latestValidSchemaVersion?.id ? words.live : undefined,
      href: '#',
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
      label: words.week.requests,
      value: formatCompact(week.totalRequests),
      change:
        moved === undefined ? undefined : movedWords.by(moved >= 0, percent(Math.abs(moved), 1)),
      tone: moved === undefined ? undefined : moved < 0 ? 'danger' : 'success',
      trend: requests,
    },
    {
      label: words.week.errorRate,
      value: percent(errorRate(week), 2),
      change:
        points === undefined
          ? undefined
          : movedWords.by(points > 0, movedWords.points(Math.abs(points).toFixed(2))),
      tone: points === undefined ? undefined : points > 0 ? 'danger' : 'success',
      trend: week.failuresOverTime.map((point, index) =>
        requests[index] ? point.value / requests[index]! : 0,
      ),
    },
    {
      label: words.week.latency,
      value: words.milliseconds(Math.round(week.duration.p95)),
      change:
        slower === undefined
          ? undefined
          : movedWords.by(slower > 0, words.milliseconds(Math.abs(Math.round(slower)))),
      tone: slower === undefined ? undefined : slower > 0 ? 'danger' : 'success',
      trend: week.durationOverTime.map(point => point.duration.p95),
    },
    {
      label: words.week.clients,
      value: String(week.clients.edges.length),
      change: previous ? words.newClients(fresh) : undefined,
      trend: requests,
    },
  ];
}

/** The week in the words the page's head is made from. */
export function toTargetWeekWords(target: TargetOverviewData | null | undefined, now: Date) {
  // The newest version that composed is the live one. A newer one that failed is not.
  const valid = target?.latestValidSchemaVersion;
  const latest =
    target?.schemaVersions.edges.find(edge => edge.node.id === valid?.id)?.node ??
    valid ??
    undefined;
  const week = target?.operationsStats;
  return {
    version: latest ? hashOf(latest) : undefined,
    since: latest
      ? dayLabel(latest.date, now) === timeWords.today
        ? timeOf(latest.date)
        : when(latest.date, now)
      : undefined,
    publishes: target?.schemaVersionsCount ?? 0,
    clients: week?.clients.edges.length ?? 0,
    requests: formatCompact(week?.totalRequests ?? 0),
    errorRate: percent(week ? errorRate(week) : 0, 2),
    unused: toUnusedFields(target).length,
  };
}
