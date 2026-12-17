import { graphql } from '../__generated__';
import type { SchemaChecksQuery } from '../__generated__/graphql';
import type { CheckRow } from '../../components/blocks/checks/checks-block';
import type { StatGroupEntry } from '../../components/blocks/stat-group/stat-group';
import { timeAgo } from './format';
import { changesInWords, plural, shortId } from './schema-history';

/** A target's schema checks, newest first, and the rules they are judged by. */
export const SchemaChecksDocument = graphql(`
  query SchemaChecks($target: TargetReferenceInput!, $first: Int!) {
    target(reference: $target) {
      id
      slug
      allowSchemaCheckSelfApproval
      failDiffOnDangerousChange
      conditionalBreakingChangeConfiguration {
        isEnabled
        period
      }
      schemaCheckServiceNames
      contracts {
        edges {
          node {
            id
          }
        }
      }
      project {
        id
        slug
        type
        schemaPolicy {
          id
          rules {
            severity
          }
        }
      }
      schemaChecks(first: $first) {
        pageInfo {
          hasNextPage
        }
        edges {
          node {
            __typename
            id
            createdAt
            serviceName
            contextId
            githubRepository
            hasSchemaCompositionErrors
            unapprovedBreakingSchemaChangeCount
            meta {
              author
              commit
            }
            schemaChanges {
              edges {
                node {
                  severityLevel
                  isSafeBasedOnUsage
                }
              }
            }
            schemaPolicyErrors {
              edges {
                node {
                  message
                }
              }
            }
            ... on SuccessfulSchemaCheck {
              isApproved
              approvedBy {
                id
                displayName
              }
            }
            ... on FailedSchemaCheck {
              compositionErrors {
                edges {
                  node {
                    message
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

export type SchemaChecksTarget = NonNullable<SchemaChecksQuery['target']>;
type Check = SchemaChecksTarget['schemaChecks']['edges'][number]['node'];

const results = {
  failed: { tone: 'danger', label: 'Failed' },
  approved: { tone: 'info', label: 'Approved' },
  passed: { tone: 'success', label: 'Passed' },
} as const;

export type ChecksRow = Omit<CheckRow, 'href' | 'render'> & {
  /** Whether the check found any change, for Only with changes. */
  changed: boolean;
  failed: boolean;
  awaiting: boolean;
};

function foundBy(check: Check): string {
  const levels = (check.schemaChanges?.edges ?? []).map(edge => edge.node);
  if (check.__typename === 'FailedSchemaCheck' && check.hasSchemaCompositionErrors) {
    return `Composition failed, ${plural(Math.max(check.compositionErrors?.edges.length ?? 0, 1), 'error')}`;
  }
  const policy = check.schemaPolicyErrors?.edges.length ?? 0;
  const safe = levels.filter(level => level.severityLevel !== 'BREAKING');
  const unapproved = check.unapprovedBreakingSchemaChangeCount;
  if (check.__typename === 'SuccessfulSchemaCheck' && check.isApproved) {
    const breaking = levels.length - safe.length;
    return `${plural(breaking, 'breaking change')}, approved${
      check.approvedBy ? ` by ${check.approvedBy.displayName.split(' ')[0]}` : ''
    }`;
  }
  const parts = [
    policy > 0 ? plural(policy, 'policy error') : undefined,
    unapproved > 0 ? plural(unapproved, 'unapproved breaking change') : undefined,
  ].filter((part): part is string => part !== undefined);
  if (parts.length === 0) {
    return levels.length === 0 ? 'No changes' : changesInWords(levels);
  }
  return [...parts, safe.length > 0 ? changesInWords(safe).replace(/ changes?$/, '') : undefined]
    .filter(Boolean)
    .join(', ');
}

/** The pull request or branch a check came from. */
export const contextOf = (check: {
  contextId?: string | null;
  githubRepository?: string | null;
}) =>
  check.contextId
    ? check.githubRepository && /^\d+$/.test(check.contextId)
      ? `${check.githubRepository}#${check.contextId}`
      : check.contextId
    : undefined;

/** The checks as the Checks block lists them, newest first. */
export const toCheckRows = (
  target: SchemaChecksTarget | null | undefined,
  now: Date,
): ChecksRow[] =>
  (target?.schemaChecks.edges ?? []).map(({ node: check }) => {
    const failed = check.__typename === 'FailedSchemaCheck';
    const approved = check.__typename === 'SuccessfulSchemaCheck' && check.isApproved;
    const found = foundBy(check);
    return {
      id: check.id,
      check: shortId(check.id),
      result: failed ? results.failed : approved ? results.approved : results.passed,
      found,
      subgraph: check.serviceName ?? undefined,
      author: check.meta?.author ?? '',
      context: contextOf(check),
      when: timeAgo(check.createdAt, now),
      changed: found !== 'No changes',
      failed,
      awaiting: failed && check.unapprovedBreakingSchemaChangeCount > 0,
    };
  });

const numbers = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine'];

/** "5 of the last 20 checks failed. Two await approval." */
export function checksHead(rows: readonly ChecksRow[]): string {
  const failed = rows.filter(row => row.failed).length;
  const awaiting = rows.filter(row => row.awaiting).length;
  const said =
    failed === 0
      ? `The last ${plural(rows.length, 'check')} passed.`
      : `${failed} of the last ${plural(rows.length, 'check')} failed.`;
  return awaiting === 0
    ? said
    : `${said} ${numbers[awaiting] ?? awaiting} ${awaiting === 1 ? 'awaits' : 'await'} approval.`;
}

const rule = (label: string, value: string, caption: string): StatGroupEntry => ({
  label,
  value,
  caption,
});

/** How checks decide on this target, for the tray above the list. */
export function toCheckRuleStats(target: SchemaChecksTarget | null | undefined): StatGroupEntry[] {
  if (!target) {
    return [];
  }
  const usage = target.conditionalBreakingChangeConfiguration;
  const rules = target.project.schemaPolicy?.rules ?? [];
  const failing = rules.filter(one => one.severity === 'ERROR').length;
  const contracts = target.contracts.edges.length;
  return [
    usage.isEnabled
      ? rule(
          'Breaking changes',
          'Safe when unused',
          `no requests in ${plural(usage.period, 'day')}`,
        )
      : rule('Breaking changes', 'Always fail', 'the usage rule is off'),
    target.failDiffOnDangerousChange
      ? rule('Dangerous changes', 'Fail', 'treated as breaking')
      : rule('Dangerous changes', 'Pass', 'not treated as breaking'),
    target.allowSchemaCheckSelfApproval
      ? rule('Self-approval', 'On', 'authors can approve')
      : rule('Self-approval', 'Off', 'someone else approves'),
    rules.length > 0
      ? rule('Schema policy', plural(rules.length, 'rule'), `${failing} fail the check`)
      : rule('Schema policy', 'No rules', 'nothing is linted'),
    ...(target.project.type === 'SINGLE'
      ? []
      : [
          contracts > 0
            ? rule('Contracts', String(contracts), 'checked every time')
            : rule('Contracts', 'None', 'default graph only'),
        ]),
  ];
}

/** One check of a target: what it found, in the default graph and in each contract's. */
export const SchemaCheckDocument = graphql(`
  query SchemaCheck($target: TargetReferenceInput!, $id: ID!) {
    target(reference: $target) {
      id
      slug
      conditionalBreakingChangeConfiguration {
        isEnabled
        period
        targets {
          id
          slug
        }
      }
      project {
        id
        type
      }
      schemaCheck(id: $id) {
        __typename
        id
        createdAt
        serviceName
        contextId
        githubRepository
        hasSchemaCompositionErrors
        unapprovedBreakingSchemaChangeCount
        schemaSDL
        meta {
          author
          commit
        }
        schemaVersion {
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
        breakingSchemaChanges {
          edges {
            node {
              message(withSafeBasedOnUsageNote: false)
              kind
              path
              isSafeBasedOnUsage
              approval {
                approvedBy {
                  id
                  displayName
                }
              }
              usageStatistics {
                topAffectedOperations {
                  hash
                  name
                  count
                  countFormatted
                  percentageFormatted
                }
                topAffectedClients {
                  name
                  percentage
                  percentageFormatted
                }
              }
              affectedAppDeployments(first: 5) {
                edges {
                  node {
                    id
                    name
                    version
                    totalAffectedOperations
                  }
                }
              }
            }
          }
        }
        safeSchemaChanges {
          edges {
            node {
              message(withSafeBasedOnUsageNote: false)
              kind
              path
              severityLevel
            }
          }
        }
        schemaPolicyWarnings {
          edges {
            node {
              message
              ruleId
              start {
                line
              }
            }
          }
        }
        schemaPolicyErrors {
          edges {
            node {
              message
              ruleId
              start {
                line
              }
            }
          }
        }
        contractChecks {
          edges {
            node {
              id
              contractName
              isSuccess
              unapprovedBreakingSchemaChangeCount
              compositeSchemaSDL
              supergraphSDL
              breakingSchemaChanges {
                edges {
                  node {
                    message(withSafeBasedOnUsageNote: false)
                    kind
                    path
                    isSafeBasedOnUsage
                  }
                }
              }
              safeSchemaChanges {
                edges {
                  node {
                    message(withSafeBasedOnUsageNote: false)
                    kind
                    path
                    severityLevel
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
            }
          }
        }
        ... on SuccessfulSchemaCheck {
          compositeSchemaSDL
          supergraphSDL
          isApproved
          approvalComment
          approvedBy {
            id
            displayName
          }
        }
        ... on FailedSchemaCheck {
          compositeSchemaSDL
          supergraphSDL
          canBeApproved
          canBeApprovedByViewer
          compositionErrors {
            edges {
              node {
                message
              }
            }
          }
        }
      }
    }
  }
`);

export const ApproveFailedSchemaCheckDocument = graphql(`
  mutation ApproveFailedSchemaCheck($input: ApproveFailedSchemaCheckInput!) {
    approveFailedSchemaCheck(input: $input) {
      ok {
        schemaCheck {
          id
        }
      }
      error {
        message
      }
    }
  }
`);
