import { graphql } from '../__generated__';
import type { SchemaVersionsQuery } from '../__generated__/graphql';
import type { VersionRow } from '../../components/blocks/history/versions-block';
import type { StatGroupEntry } from '../../components/blocks/stat-group/stat-group';
import type { TableStatus } from '../../components/data/table/table';
import { dayLabel, timeOf } from './format';

/** A target's versions, newest first, and which one is live. */
export const SchemaVersionsDocument = graphql(`
  query SchemaVersions($target: TargetReferenceInput!, $first: Int!) {
    target(reference: $target) {
      id
      slug
      project {
        id
        slug
        type
      }
      contracts {
        edges {
          node {
            id
          }
        }
      }
      latestValidSchemaVersion {
        id
        date
        meta {
          author
        }
        schemas {
          edges {
            cursor
          }
        }
      }
      schemaVersions(first: $first) {
        pageInfo {
          hasNextPage
        }
        edges {
          node {
            id
            date
            isComposable
            isFirstComposableVersion
            meta {
              author
              commit
            }
            origin {
              __typename
              ... on SchemaVersionPublishOrigin {
                publishedSubgraphs {
                  name
                }
              }
              ... on SchemaVersionSubgraphRemoveOrigin {
                removedSubgraphs {
                  name
                }
              }
              ... on SchemaVersionPromoteOrigin {
                targetSlug
                schemaVersionId
              }
            }
            schemaChanges {
              edges {
                node {
                  severityLevel
                  isSafeBasedOnUsage
                }
              }
            }
            schemaCompositionErrors {
              edges {
                node {
                  message
                }
              }
            }
            contractVersions {
              edges {
                node {
                  id
                  isComposable
                }
              }
            }
          }
        }
      }
    }
  }
`);

export type SchemaVersionsTarget = NonNullable<SchemaVersionsQuery['target']>;
type Version = SchemaVersionsTarget['schemaVersions']['edges'][number]['node'];

export const plural = (count: number, one: string) => `${count} ${one}${count === 1 ? '' : 's'}`;

/** A version's or a check's short id, as the lists show it. */
export const shortId = (id: string) => id.slice(0, 7);

/** "Today 14:02", "Yesterday 09:15" or "19 Nov 09:15". */
export const whenOf = (date: string, now: Date) => `${dayLabel(date, now)} ${timeOf(date)}`;

type Level = { severityLevel: string; isSafeBasedOnUsage: boolean };

/** What a set of changes amounts to in a few words: "1 breaking change with no usage, 3 safe". */
export function changesInWords(levels: readonly Level[]): string {
  const breaking = levels.filter(level => level.severityLevel === 'BREAKING');
  const dangerous = levels.filter(level => level.severityLevel === 'DANGEROUS').length;
  const safe = levels.filter(level => level.severityLevel === 'SAFE').length;
  const used = breaking.filter(level => !level.isSafeBasedOnUsage).length;
  const parts = [
    breaking.length > 0
      ? `${plural(breaking.length, 'breaking change')}${
          used === 0 ? ' with no usage' : used < breaking.length ? `, ${used} in use` : ''
        }`
      : undefined,
    dangerous > 0 ? plural(dangerous, 'dangerous change') : undefined,
    safe > 0 ? plural(safe, 'safe change') : undefined,
  ].filter((part): part is string => part !== undefined);
  // After the first part the kind alone is enough: "2 breaking changes, 6 safe".
  return parts.length === 0
    ? 'No schema changes'
    : [parts[0]!, ...parts.slice(1).map(part => part.replace(/ changes?$/, ''))].join(', ');
}

const statuses = {
  live: { tone: 'success', label: 'Live' },
  composes: { tone: 'neutral', label: 'Composes' },
  valid: { tone: 'neutral', label: 'Valid' },
  notComposed: { tone: 'danger', label: 'Didn’t compose' },
  notValid: { tone: 'danger', label: 'Not valid' },
  contractFailed: { tone: 'warning', label: 'Contract failed' },
} satisfies Record<string, TableStatus>;

export type HistoryRow = Omit<VersionRow, 'href' | 'render'> & {
  /** The subgraphs the version touched, for the Subgraph filter. */
  subgraphs: readonly string[];
  /** Whether the schema changed, for Only with changes. */
  changed: boolean;
  composes: boolean;
};

const originOf = (version: Version): HistoryRow['origin'] & { subgraphs: string[] } => {
  const { origin } = version;
  if (origin.__typename === 'SchemaVersionPromoteOrigin') {
    return {
      kind: 'Promoted from',
      labels: [{ label: `${origin.targetSlug}@${shortId(origin.schemaVersionId)}` }],
      subgraphs: [],
    };
  }
  const subgraphs =
    origin.__typename === 'SchemaVersionPublishOrigin'
      ? (origin.publishedSubgraphs ?? []).map(subgraph => subgraph.name)
      : origin.removedSubgraphs.map(subgraph => subgraph.name);
  return {
    kind: origin.__typename === 'SchemaVersionPublishOrigin' ? 'Published' : 'Removed',
    labels:
      subgraphs.length > 0
        ? subgraphs.map(label => ({ label, icon: 'package' as const }))
        : undefined,
    subgraphs,
  };
};

/** The versions as the Versions block lists them, newest first. */
export function toHistoryRows(
  target: SchemaVersionsTarget | null | undefined,
  now: Date,
): HistoryRow[] {
  const monolith = target?.project.type === 'SINGLE';
  const live = target?.latestValidSchemaVersion?.id;
  return (target?.schemaVersions.edges ?? []).map(({ node: version }) => {
    const errors = version.schemaCompositionErrors?.edges.length ?? 0;
    const levels = (version.schemaChanges?.edges ?? []).map(edge => edge.node);
    const contractFailed = (version.contractVersions?.edges ?? []).some(
      edge => !edge.node.isComposable,
    );
    const { subgraphs, ...origin } = originOf(version);
    return {
      id: version.id,
      version: shortId(version.id),
      status:
        version.id === live
          ? statuses.live
          : !version.isComposable
            ? statuses[monolith ? 'notValid' : 'notComposed']
            : contractFailed
              ? statuses.contractFailed
              : statuses[monolith ? 'valid' : 'composes'],
      changes: !version.isComposable
        ? plural(Math.max(errors, 1), 'error')
        : version.isFirstComposableVersion
          ? `First ${monolith ? 'valid version' : 'version that composes'}`
          : changesInWords(levels),
      origin,
      author: version.meta?.author ?? '',
      commit: version.meta?.commit ? shortId(version.meta.commit) : undefined,
      when: whenOf(version.date, now),
      subgraphs,
      changed: levels.length > 0 || !version.isComposable,
      composes: version.isComposable,
    };
  });
}

/** What is live now, for the tray above the list. */
export function toLiveStats(
  target: SchemaVersionsTarget | null | undefined,
  rows: readonly HistoryRow[],
  now: Date,
): StatGroupEntry[] {
  const live = target?.latestValidSchemaVersion;
  if (!target || !live) {
    return [];
  }
  const row = rows.find(one => one.id === live.id);
  const contracts = target.contracts.edges.length;
  return [
    {
      label: 'Version',
      value: shortId(live.id),
      caption: typeof row?.changes === 'string' ? row.changes : undefined,
    },
    {
      label: 'Since',
      value: whenOf(live.date, now),
      caption: live.meta?.author ? `published by ${live.meta.author}` : undefined,
    },
    ...(target.project.type === 'SINGLE'
      ? []
      : [
          {
            label: 'Subgraphs',
            value: String(live.schemas.edges.length),
            caption: row ? `${row.subgraphs.length} updated` : undefined,
          },
          {
            label: 'Contracts',
            value: String(contracts),
            caption: contracts ? 'on this target' : 'none',
          },
        ]),
  ];
}

/** One version of a target's schema: what it changed, in which subgraphs, and its SDL. */
export const SchemaVersionDocument = graphql(`
  query SchemaVersion($target: TargetReferenceInput!, $id: ID!) {
    target(reference: $target) {
      id
      slug
      project {
        id
        type
      }
      latestValidSchemaVersion {
        id
      }
      schemaVersion(id: $id) {
        id
        date
        isComposable
        isFirstComposableVersion
        hasSchemaChanges
        sdl
        supergraph
        meta {
          author
          commit
        }
        origin {
          __typename
          ... on SchemaVersionPublishOrigin {
            publishedSubgraphs {
              name
            }
          }
          ... on SchemaVersionSubgraphRemoveOrigin {
            removedSubgraphs {
              name
            }
          }
          ... on SchemaVersionPromoteOrigin {
            targetSlug
            schemaVersionId
          }
        }
        previousDiffableSchemaVersion {
          id
          sdl
          supergraph
          schemas {
            edges {
              node {
                __typename
                ... on CompositeSchema {
                  id
                  service
                  commit
                  source
                }
                ... on SingleSchema {
                  id
                  commit
                  source
                }
              }
            }
          }
        }
        schemaChanges {
          edges {
            node {
              message(withSafeBasedOnUsageNote: false)
              kind
              path
              severityLevel
              isSafeBasedOnUsage
            }
          }
        }
        schemaCompositionErrors {
          edges {
            node {
              message
            }
          }
        }
        contractVersions {
          edges {
            node {
              id
              contractName
              isComposable
              hasSchemaChanges
              schemaChanges {
                edges {
                  node {
                    severityLevel
                  }
                }
              }
            }
          }
        }
        schemas {
          edges {
            node {
              __typename
              ... on CompositeSchema {
                id
                service
                commit
                source
              }
              ... on SingleSchema {
                id
                commit
                source
              }
            }
          }
        }
      }
    }
  }
`);
